import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { connectDatabase } from '../config/db.js'
import Provider from '../models/Provider.js'
import AuthSession from '../models/AuthSession.js'
import RepairRequest from '../models/RepairRequest.js'
import User from '../models/User.js'
import { createApp } from '../src/app.js'
import { createAuthSession } from '../services/authSessionService.js'

describe('admin verification and image upload access', () => {
  let database
  let app

  before(async () => {
    process.env.NODE_ENV = 'test'
    process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters'
    process.env.JWT_EXPIRES_IN = '1h'
    database = await MongoMemoryServer.create()
    await connectDatabase(database.getUri())
    await Promise.all([User.init(), Provider.init(), RepairRequest.init(), AuthSession.init()])
    app = createApp()
  })

  after(async () => {
    await mongoose.disconnect()
    await database.stop()
  })

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Provider.deleteMany({}),
      RepairRequest.deleteMany({}),
      mongoose.connection.db.collection('security_rate_limits').deleteMany({}),
      AuthSession.deleteMany({}),
    ])
  })

  async function registerCustomer(email = 'customer@example.com') {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Customer User', email, password: 'secure-password-123' })
    assert.equal(response.status, 201)
    const session = await createAuthSession(response.body.user._id)
    return { token: session.token, user: response.body.user }
  }

  async function registerProvider(email = 'provider@example.com') {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Provider User',
        email,
        password: 'secure-password-123',
        role: 'provider',
        businessName: `${email.split('@')[0]} Repairs`,
        serviceCategories: ['laptops'],
        serviceAreas: ['Northside'],
      })
    assert.equal(response.status, 201)
    const profile = await Provider.findOne({ owner: response.body.user._id })
    const session = await createAuthSession(response.body.user._id)
    return {
      token: session.token,
      user: response.body.user,
      providerId: profile._id.toString(),
    }
  }

  async function createAdmin() {
    const user = await User.create({
      name: 'Platform Admin',
      email: 'admin@example.com',
      password: 'secure-password-456',
      role: 'admin',
    })
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'secure-password-456' })
    assert.equal(login.status, 200)
    const session = await createAuthSession(user._id)
    return { user, token: session.token }
  }

  it('restricts provider review to admins and persists approve/reject decisions', async () => {
    const customer = await registerCustomer()
    const provider = await registerProvider()
    const rejectedProvider = await registerProvider('rejected@example.com')
    const admin = await createAdmin()

    const noToken = await request(app).get('/api/admin/overview')
    const customerDenied = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customer.token}`)
    const pending = await request(app)
      .get('/api/admin/providers/pending')
      .set('Authorization', `Bearer ${admin.token}`)
    const approved = await request(app)
      .patch(`/api/admin/providers/${provider.providerId}/verification`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ decision: 'approve' })
    const rejected = await request(app)
      .patch(`/api/admin/providers/${rejectedProvider.providerId}/verification`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ decision: 'reject', reason: 'Business registration could not be verified.' })
    const repeatedDecision = await request(app)
      .patch(`/api/admin/providers/${provider.providerId}/verification`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ decision: 'reject' })

    assert.equal(noToken.status, 401)
    assert.equal(customerDenied.status, 403)
    assert.equal(pending.status, 200)
    assert.equal(pending.body.providers.length, 2)
    assert.equal(pending.body.providers[0].owner.password, undefined)
    assert.equal(approved.status, 200)
    assert.equal(approved.body.provider.verificationStatus, 'verified')
    assert.equal(rejected.status, 200)
    assert.equal(rejected.body.provider.verificationStatus, 'rejected')
    assert.equal(repeatedDecision.status, 409)

    const storedProvider = await Provider.findOne({ owner: provider.user._id })
    const storedRejectedProvider = await Provider.findOne({ owner: rejectedProvider.user._id })
    assert.equal(storedProvider.verificationReviewedBy.toString(), admin.user._id.toString())
    assert.ok(storedProvider.verificationReviewedAt instanceof Date)
    assert.equal(storedRejectedProvider.verificationReason, 'Business registration could not be verified.')
  })

  it('reports real platform counts to admins only', async () => {
    const customer = await registerCustomer()
    const provider = await registerProvider()
    const admin = await createAdmin()
    const denied = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${provider.token}`)
    const response = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${admin.token}`)

    assert.equal(denied.status, 403)
    assert.equal(response.status, 200)
    assert.equal(response.body.statistics.totalUsers, 3)
    assert.equal(response.body.statistics.totalProviders, 1)
    assert.equal(response.body.statistics.pendingProviders, 1)
    assert.equal(response.body.statistics.totalRepairs, 0)
    assert.ok(customer.user)
  })

  it('rejects unauthenticated/provider uploads and never reports missing Cloudinary as success', async () => {
    const customer = await registerCustomer()
    const provider = await registerProvider()
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
      'base64',
    )
    const noToken = await request(app)
      .post('/api/uploads/images')
      .attach('image', png, { filename: 'device.png', contentType: 'image/png' })
    const providerDenied = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${provider.token}`)
      .attach('image', png, { filename: 'device.png', contentType: 'image/png' })
    const customerDeniedLogo = await request(app)
      .post('/api/uploads/provider-logo')
      .set('Authorization', `Bearer ${customer.token}`)
      .attach('image', png, { filename: 'logo.png', contentType: 'image/png' })
    const invalidContent = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${customer.token}`)
      .attach('image', Buffer.from('not an image'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
    const unsupportedMime = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${customer.token}`)
      .attach('image', png, { filename: 'device.gif', contentType: 'image/gif' })
    const oversized = await request(app)
      .post('/api/uploads/images')
      .set('Authorization', `Bearer ${customer.token}`)
      .attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: 'oversized.png',
        contentType: 'image/png',
      })

    const cloudinaryKeys = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ]
    const savedValues = cloudinaryKeys.map((key) => process.env[key])
    cloudinaryKeys.forEach((key) => delete process.env[key])
    let unconfigured
    let providerLogoUnconfigured
    try {
      unconfigured = await request(app)
        .post('/api/uploads/images')
        .set('Authorization', `Bearer ${customer.token}`)
        .attach('image', png, { filename: 'device.png', contentType: 'image/png' })
    } finally {
      cloudinaryKeys.forEach((key, index) => {
        if (savedValues[index] === undefined) {
          delete process.env[key]
        } else {
          process.env[key] = savedValues[index]
        }
      })
    }
    cloudinaryKeys.forEach((key) => delete process.env[key])
    try {
      providerLogoUnconfigured = await request(app)
        .post('/api/uploads/provider-logo')
        .set('Authorization', `Bearer ${provider.token}`)
        .attach('image', png, { filename: 'logo.png', contentType: 'image/png' })
    } finally {
      cloudinaryKeys.forEach((key, index) => {
        if (savedValues[index] === undefined) {
          delete process.env[key]
        } else {
          process.env[key] = savedValues[index]
        }
      })
    }

    assert.equal(noToken.status, 401)
    assert.equal(providerDenied.status, 403)
    assert.equal(customerDeniedLogo.status, 403)
    assert.equal(invalidContent.status, 400)
    assert.equal(unsupportedMime.status, 400)
    assert.equal(unsupportedMime.body.error.code, 'INVALID_IMAGE_TYPE')
    assert.equal(oversized.status, 413)
    assert.equal(oversized.body.error.code, 'IMAGE_TOO_LARGE')
    assert.equal(unconfigured.status, 503)
    assert.equal(unconfigured.body.error.code, 'CLOUDINARY_NOT_CONFIGURED')
    assert.equal(providerLogoUnconfigured.status, 503)
    assert.equal(providerLogoUnconfigured.body.error.code, 'CLOUDINARY_NOT_CONFIGURED')
  })
})
