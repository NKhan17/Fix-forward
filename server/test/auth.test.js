import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import express from 'express'
import mongoose from 'mongoose'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { connectDatabase } from '../config/db.js'
import Provider from '../models/Provider.js'
import AuthSession from '../models/AuthSession.js'
import User from '../models/User.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { errorHandler } from '../middleware/errorHandler.js'
import { createApp } from '../src/app.js'
import cookieParser from 'cookie-parser'
import { createAuthSession } from '../services/authSessionService.js'

const customer = {
  name: 'Taylor Repair',
  email: 'taylor@example.com',
  password: 'secure-password-123',
}

describe('authentication API', () => {
  let database
  let app
  let roleApp

  before(async () => {
    process.env.NODE_ENV = 'test'
    process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters'
    process.env.JWT_EXPIRES_IN = '1h'
    database = await MongoMemoryServer.create()
    await connectDatabase(database.getUri())
    await Promise.all([User.init(), Provider.init(), AuthSession.init()])

    app = createApp()
    roleApp = express()
    roleApp.use(cookieParser())
    roleApp.get(
      '/admin-only',
      authenticate,
      authorizeRoles('admin'),
      (_request, response) => response.json({ access: 'granted' }),
    )
    roleApp.use(errorHandler)
  })

  after(async () => {
    await mongoose.disconnect()
    await database.stop()
  })

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Provider.deleteMany({})])
    await mongoose.connection.db.collection('security_rate_limits').deleteMany({})
    await AuthSession.deleteMany({})
  })

  it('registers customers with hashed passwords and never returns the hash', async () => {
    const response = await request(app).post('/api/auth/register').send(customer)

    assert.equal(response.status, 201)
    assert.equal(response.body.user.role, 'customer')
    assert.equal(response.body.token, undefined)
    assert.ok(response.headers['set-cookie'])
    assert.equal(response.body.user.password, undefined)
    assert.equal(response.body.user.privacyPolicyVersion, undefined)

    const storedUser = await User.findOne({ email: customer.email }).select('+password')
    assert.notEqual(storedUser.password, customer.password)
    assert.equal(await storedUser.comparePassword(customer.password), true)
  })

  it('records privacy and terms acceptance timestamps only when the user accepts', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        ...customer,
        email: 'consent@example.com',
        privacyAccepted: true,
        termsAccepted: true,
      })

    assert.equal(response.status, 201)
    const storedUser = await User.findById(response.body.user._id)
    assert.equal(storedUser.privacyPolicyVersion, '1.0')
    assert.ok(storedUser.privacyPolicyAcceptedAt instanceof Date)
    assert.equal(storedUser.termsVersion, '1.0')
    assert.ok(storedUser.termsAcceptedAt instanceof Date)
  })

  it('creates provider profiles in the pending verification state', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        ...customer,
        email: 'provider@example.com',
        role: 'provider',
        businessName: 'Northside Repairs',
        serviceCategories: ['laptops', 'smartphones'],
        serviceAreas: ['Northside'],
      })

    assert.equal(response.status, 201)
    assert.equal(response.body.user.role, 'provider')
    assert.equal(response.body.provider.verificationStatus, 'pending')
    assert.deepEqual(response.body.provider.serviceCategories, ['laptops', 'smartphones'])

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', response.headers['set-cookie'])
    assert.equal(me.status, 200)
    assert.equal(me.body.provider.businessName, 'Northside Repairs')
  })

  it('rejects public admin registration and malformed provider registration', async () => {
    const adminResponse = await request(app)
      .post('/api/auth/register')
      .send({ ...customer, role: 'admin' })
    const providerResponse = await request(app)
      .post('/api/auth/register')
      .send({ ...customer, email: 'incomplete-provider@example.com', role: 'provider' })

    assert.equal(adminResponse.status, 400)
    assert.equal(providerResponse.status, 400)
    assert.equal(await User.countDocuments(), 0)
  })

  it('rejects duplicate email addresses regardless of letter case', async () => {
    const first = await request(app).post('/api/auth/register').send(customer)
    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ ...customer, email: customer.email.toUpperCase() })

    assert.equal(first.status, 201)
    assert.equal(duplicate.status, 409)
    assert.equal(duplicate.body.error.code, 'ACCOUNT_UNAVAILABLE')
    assert.equal(duplicate.body.error.message, 'Unable to create this account')
  })

  it('logs in valid users and rejects unknown users or incorrect passwords', async () => {
    await request(app).post('/api/auth/register').send(customer)

    const validLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: customer.email.toUpperCase(), password: customer.password })
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: customer.email, password: 'wrong-password' })
    const unknownUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: customer.password })

    assert.equal(validLogin.status, 200)
    assert.equal(validLogin.body.token, undefined)
    assert.ok(validLogin.headers['set-cookie'])
    assert.equal(validLogin.body.user.password, undefined)
    assert.equal(wrongPassword.status, 401)
    assert.equal(unknownUser.status, 401)
  })

  it('rate-limits repeated login attempts for the same email', async () => {
    const attempts = []
    for (let index = 0; index < 6; index += 1) {
      attempts.push(await request(app)
        .post('/api/auth/login')
        .send({ email: 'limited@example.com', password: 'wrong-password' }))
    }

    assert.deepEqual(attempts.slice(0, 5).map((response) => response.status), [401, 401, 401, 401, 401])
    assert.equal(attempts[5].status, 429)
    assert.equal(attempts[5].body.error.code, 'RATE_LIMITED')
  })

  it('protects the current-user endpoint and enforces role authorization', async () => {
    const customerRegistration = await request(app)
      .post('/api/auth/register')
      .send(customer)
    const noToken = await request(app).get('/api/auth/me')
    const cookie = customerRegistration.headers['set-cookie']
    const csrfResponse = await request(app)
      .get('/api/auth/csrf')
      .set('Cookie', cookie)
    const csrfToken = csrfResponse.body.csrfToken
    const validCookie = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie)
    const invalidCookie = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'fixforward-session=invalid-token')
    const forbidden = await request(roleApp)
      .get('/admin-only')
      .set('Cookie', cookie)

    const admin = await User.create({
      name: 'Platform Admin',
      email: 'admin@example.com',
      password: 'secure-password-456',
      role: 'admin',
    })
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'secure-password-456' })
    const adminSession = await createAuthSession(admin._id)
    const allowed = await request(roleApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminSession.token}`)

    assert.equal(noToken.status, 401)
    assert.equal(validCookie.status, 200)
    assert.equal(invalidCookie.status, 401)
    assert.equal(forbidden.status, 403)
    assert.equal(allowed.status, 200)
    assert.deepEqual(allowed.body, { access: 'granted' })
    assert.ok(csrfToken)
  })

  it('requires CSRF, revokes sessions, and rejects expired sessions', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ ...customer, email: 'session@example.com' })
    const cookie = registration.headers['set-cookie']
    const csrfResponse = await request(app)
      .get('/api/auth/csrf')
      .set('Cookie', cookie)
    const csrfToken = csrfResponse.body.csrfToken

    const missingCsrf = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
    const invalidCsrf = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', 'invalid')
    const untrustedOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .set('Origin', 'https://untrusted.example')
    const validLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
    const revoked = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie)

    assert.equal(missingCsrf.status, 403)
    assert.equal(invalidCsrf.status, 403)
    assert.equal(untrustedOrigin.status, 403)
    assert.equal(validLogout.status, 200)
    assert.equal(validLogout.headers['set-cookie'][0].includes('fixforward-session=;'), true)
    assert.equal(revoked.status, 401)

    const expiredSession = await createAuthSession(registration.body.user._id)
    await AuthSession.updateOne(
      { sessionId: expiredSession.sessionId },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    )
    const expiredCookie = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `fixforward-session=${expiredSession.token}`)
    assert.equal(expiredCookie.status, 401)

    const expiredJwt = jwt.sign(
      { sid: 'expired-jwt-session' },
      process.env.JWT_SECRET,
      {
        subject: registration.body.user._id,
        expiresIn: -1,
        algorithm: 'HS256',
      },
    )
    const expiredJwtCookie = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `fixforward-session=${expiredJwt}`)
    assert.equal(expiredJwtCookie.status, 401)
  })

  it('persists active sessions across database reconnects', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ ...customer, email: 'persistent-session@example.com' })
    const cookie = registration.headers['set-cookie']

    await mongoose.disconnect()
    await connectDatabase(database.getUri())

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie)
    assert.equal(me.status, 200)

    const revokedSession = await createAuthSession(registration.body.user._id)
    await AuthSession.updateOne(
      { sessionId: revokedSession.sessionId },
      { $set: { revokedAt: new Date() } },
    )
    await mongoose.disconnect()
    await connectDatabase(database.getUri())
    const revoked = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `fixforward-session=${revokedSession.token}`)
    assert.equal(revoked.status, 401)
  })

  it('reports database readiness and applies the configured CORS origin', async () => {
    const health = await request(app).get('/api/health')
    const allowedOrigin = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
    const deniedOrigin = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example')
    const preflight = await request(app)
      .options('/api/auth/logout')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'x-csrf-token')

    assert.equal(health.status, 200)
    assert.deepEqual(health.body, {
      status: 'ok',
      service: 'fixforward-api',
      database: 'connected',
    })
    assert.equal(allowedOrigin.headers['access-control-allow-origin'], 'http://localhost:5173')
    assert.equal(deniedOrigin.headers['access-control-allow-origin'], undefined)
    assert.equal(allowedOrigin.headers['x-content-type-options'], 'nosniff')
    assert.ok(allowedOrigin.headers['x-request-id'])
    assert.equal(allowedOrigin.headers['access-control-allow-credentials'], 'true')
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers['access-control-allow-credentials'], 'true')
  })
})
