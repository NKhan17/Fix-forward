import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import request from 'supertest'
import { connectDatabase } from '../config/db.js'
import Provider from '../models/Provider.js'
import AuthSession from '../models/AuthSession.js'
import DataRequest from '../models/DataRequest.js'
import RepairRequest from '../models/RepairRequest.js'
import Review from '../models/Review.js'
import User from '../models/User.js'
import { createApp } from '../src/app.js'
import { createAuthSession } from '../services/authSessionService.js'

const repairInput = {
  deviceCategory: 'laptops',
  brand: 'Lenovo',
  model: 'ThinkPad X1',
  issueCategory: 'battery',
  description: 'The battery drains quickly while the laptop is idle.',
  images: [],
  location: {
    houseBuilding: '1st Main Road',
    streetArea: 'Anandnagar, Hebbal',
    city: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    postalCode: '560024',
  },
}

describe('provider profile and locality matching', () => {
  let database
  let app
  let registrationIpCounter = 0

  before(async () => {
    process.env.NODE_ENV = 'test'
    process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters'
    process.env.JWT_EXPIRES_IN = '1h'
    database = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
    await connectDatabase(database.getUri())
    await Promise.all([
      User.init(),
      Provider.init(),
      AuthSession.init(),
      DataRequest.init(),
      RepairRequest.init(),
      Review.init(),
    ])
    app = createApp()
  })

  after(async () => {
    await mongoose.disconnect()
    await database.stop()
  })

  beforeEach(async () => {
    registrationIpCounter = 0
    await Promise.all([
      User.deleteMany({}),
      Provider.deleteMany({}),
      DataRequest.deleteMany({}),
      mongoose.connection.db.collection('security_rate_limits').deleteMany({}),
      AuthSession.deleteMany({}),
      RepairRequest.deleteMany({}),
      Review.deleteMany({}),
    ])
  })

  async function registerCustomer(email = 'customer@example.com') {
    registrationIpCounter += 1
    const response = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', `10.0.0.${registrationIpCounter}`)
      .send({ name: 'Repair Customer', email, password: 'secure-password-123' })
    assert.equal(response.status, 201)
    const session = await createAuthSession(response.body.user._id)
    return { token: session.token, user: response.body.user }
  }

  async function registerProvider({
    email = 'provider@example.com',
    areas = ['Anand Nagar'],
    categories = ['laptops'],
    verified = true,
  } = {}) {
    registrationIpCounter += 1
    const response = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', `10.0.0.${registrationIpCounter}`)
      .send({
        name: 'Provider Owner',
        email,
        password: 'secure-password-123',
        role: 'provider',
        businessName: `${email.split('@')[0]} Repairs`,
        serviceCategories: categories,
        serviceAreas: areas,
      })
    assert.equal(response.status, 201)
    const provider = await Provider.findOne({ owner: response.body.user._id })
    if (verified) {
      provider.verificationStatus = 'verified'
      await provider.save()
    }
    const session = await createAuthSession(response.body.user._id)
    return { token: session.token, user: response.body.user, provider }
  }

  async function createRepair(customer) {
    const response = await request(app)
      .post('/api/repairs')
      .set('Authorization', `Bearer ${customer.token}`)
      .send(repairInput)
    assert.equal(response.status, 201)
    return response.body.repair
  }

  it('lets a provider retrieve and update only their own permitted profile fields', async () => {
    const provider = await registerProvider()
    const otherProvider = await registerProvider({
      email: 'other-provider@example.com',
      areas: ['Hebbal'],
    })

    const customer = await registerCustomer()

    const unauthenticated = await request(app).get('/api/providers/profile')
    const customerDenied = await request(app)
      .get('/api/providers/profile')
      .set('Authorization', `Bearer ${customer.token}`)
    const ownProfile = await request(app)
      .get('/api/providers/profile')
      .set('Authorization', `Bearer ${provider.token}`)
    const updated = await request(app)
      .patch('/api/providers/profile')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        ownerName: 'Updated Provider Owner',
        businessName: 'Updated Repairs',
        description: 'Laptop and phone repair',
        contactNumber: '+91 98765 43210',
        shopAddress: {
          houseBuilding: '10 Shop',
          streetArea: 'Anandnagar Main Road',
          locality: 'Anandnagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560024',
          landmark: 'Near the park',
        },
        serviceAreas: ['Anand Nagar', 'Hebbal'],
        cityWideCoverage: true,
        coverageCity: 'Bengaluru',
        coveredPinCodes: ['560024'],
      })
    const protectedFields = await request(app)
      .patch('/api/providers/profile')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ verificationStatus: 'rejected', rating: 1, reviewCount: 99 })
    const editedAreas = await request(app)
      .patch('/api/providers/profile')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ serviceAreas: ['Hebbal'] })
    const otherProviderUpdate = await request(app)
      .patch('/api/providers/profile')
      .set('Authorization', `Bearer ${otherProvider.token}`)
      .send({ businessName: 'Other Provider Updated', owner: provider.provider._id })
    const providerOneStored = await Provider.findById(provider.provider._id)
    const providerTwoStored = await Provider.findById(otherProvider.provider._id)

    assert.equal(unauthenticated.status, 401)
    assert.equal(customerDenied.status, 403)
    assert.equal(ownProfile.status, 200)
    assert.equal(updated.status, 200)
    assert.equal(updated.body.provider.ownerName, 'Updated Provider Owner')
    assert.equal(updated.body.provider.businessName, 'Updated Repairs')
    assert.equal(updated.body.provider.shopAddress.locality, 'Anandnagar')
    assert.equal(updated.body.provider.verificationStatus, 'verified')
    assert.equal(updated.body.provider.rating.count, 0)
    assert.deepEqual(updated.body.provider.serviceAreas, ['Anand Nagar', 'Hebbal'])
    assert.equal(protectedFields.status, 400)
    assert.equal(editedAreas.status, 200)
    assert.deepEqual(editedAreas.body.provider.serviceAreas, ['Hebbal'])
    assert.equal(otherProviderUpdate.status, 400)
    assert.equal(providerOneStored.businessName, 'Updated Repairs')
    assert.equal(providerOneStored.shopAddress.locality, 'Anandnagar')
    assert.equal(providerTwoStored.businessName, `${otherProvider.user.email.split('@')[0]} Repairs`)
    assert.deepEqual(providerOneStored.normalizedServiceAreas, ['hebbal'])
    assert.deepEqual(providerOneStored.normalizedCoveredPinCodes, ['560024'])
    assert.equal(providerOneStored.normalizedCoverageCity, 'bengaluru')
  })

  it('records authenticated data requests without exposing another account', async () => {
    const provider = await registerProvider()
    const customer = await registerCustomer()
    const providerRequest = await request(app)
      .post('/api/data-requests')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ requestType: 'correction', details: 'Correct my business address.' })
    const customerRequest = await request(app)
      .post('/api/data-requests')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ requestType: 'access' })
    const anonymousRequest = await request(app)
      .post('/api/data-requests')
      .send({ requestType: 'deletion' })
    const stored = await DataRequest.find({}).sort({ createdAt: 1 })

    assert.equal(providerRequest.status, 201)
    assert.equal(customerRequest.status, 201)
    assert.equal(anonymousRequest.status, 401)
    assert.equal(stored.length, 2)
    assert.equal(stored[0].role, 'provider')
    assert.equal(stored[0].requestType, 'correction')
    assert.equal(stored[1].role, 'customer')
    assert.equal(stored[1].requestType, 'access')
  })

  it('reuses the authenticated reverse-geocoding service for providers', async () => {
    const provider = await registerProvider()
    const customer = await registerCustomer()
    const originalFetch = globalThis.fetch
    let remoteRequests = 0
    let failRemote = false

    globalThis.fetch = async () => {
      remoteRequests += 1
      if (failRemote) return { ok: false }
      return {
        ok: true,
        json: async () => ({
          address: {
            house_number: '10',
            road: 'Anand Nagar Main Road',
            neighbourhood: 'Anandnagar',
            city: 'Bengaluru',
            state: 'Karnataka',
            country: 'India',
            postcode: '560024',
          },
        }),
      }
    }

    try {
      const anonymous = await request(app)
        .post('/api/profile/reverse-geocode')
        .send({ latitude: 12.9716, longitude: 77.5946 })
      const providerLookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${provider.token}`)
        .send({ latitude: 12.9716, longitude: 77.5946 })
      const customerLookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ latitude: 12.9716, longitude: 77.5946 })

      assert.equal(anonymous.status, 401)
      assert.equal(providerLookup.status, 200)
      assert.equal(customerLookup.status, 200)
      assert.equal(providerLookup.body.address.streetArea, 'Anand Nagar Main Road')
      assert.equal(providerLookup.body.address.locality, 'Anandnagar')
      assert.equal(providerLookup.body.address.city, 'Bengaluru')
      assert.equal(providerLookup.body.address.pinCode, '560024')
      assert.equal(providerLookup.body.latitude, undefined)
      assert.equal(providerLookup.body.longitude, undefined)
      assert.equal(remoteRequests, 1)

      failRemote = true
      await new Promise((resolve) => setTimeout(resolve, 1100))
      const failedLookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${provider.token}`)
        .send({ latitude: 12.9717, longitude: 77.5947 })
      assert.equal(failedLookup.status, 502)
      assert.equal(failedLookup.body.error.code, 'GEOCODING_UNAVAILABLE')
      assert.equal(remoteRequests, 2)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('matches exact normalized address components and preserves privacy', async () => {
    const customer = await registerCustomer()
    const exactProvider = await registerProvider({
      email: 'exact@example.com',
      areas: ['Anand Nagar', 'Hebbal'],
    })
    const unrelatedProvider = await registerProvider({
      email: 'unrelated@example.com',
      areas: ['Whitefield'],
    })
    const cityOnlyProvider = await registerProvider({
      email: 'city-only@example.com',
      areas: ['Bengaluru'],
    })
    const pendingProvider = await registerProvider({
      email: 'pending@example.com',
      areas: ['Anand Nagar'],
      verified: false,
    })
    const cityWideProvider = await registerProvider({
      email: 'citywide@example.com',
      areas: ['Whitefield'],
    })
    await Provider.updateOne(
      { _id: cityWideProvider.provider._id },
      { $set: { cityWideCoverage: true, coverageCity: 'Bengaluru' } },
    )
    const pinProvider = await registerProvider({
      email: 'pin@example.com',
      areas: ['Whitefield'],
    })
    await Provider.updateOne(
      { _id: pinProvider.provider._id },
      { $set: { coveredPinCodes: ['560024'], normalizedCoveredPinCodes: ['560024'] } },
    )
    const phoneProvider = await registerProvider({
      email: 'phone@example.com',
      areas: ['Anand Nagar'],
      categories: ['smartphones'],
    })

    const repair = await createRepair(customer)
    const exactOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${exactProvider.token}`)
    const unrelatedOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${unrelatedProvider.token}`)
    const cityOnlyOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${cityOnlyProvider.token}`)
    const pendingOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${pendingProvider.token}`)
    const cityWideOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${cityWideProvider.token}`)
    const pinOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${pinProvider.token}`)
    const phoneOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${phoneProvider.token}`)

    assert.equal(exactOpen.status, 200)
    assert.deepEqual(exactOpen.body.repairs.map((item) => item._id), [repair._id])
    assert.equal(unrelatedOpen.body.repairs.length, 0)
    assert.equal(cityOnlyOpen.body.repairs.length, 0)
    assert.equal(pendingOpen.status, 403)
    assert.equal(cityWideOpen.body.repairs.length, 1)
    assert.equal(pinOpen.body.repairs.length, 1)
    assert.equal(phoneOpen.body.repairs.length, 0)
    assert.equal(exactOpen.body.repairs[0].location.houseBuilding, undefined)
    assert.equal(exactOpen.body.repairs[0].location.streetArea, undefined)
    assert.equal(exactOpen.body.repairs[0].location.postalCode, undefined)
  })
})
