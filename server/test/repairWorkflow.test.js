import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import request from 'supertest'
import { connectDatabase } from '../config/db.js'
import Provider from '../models/Provider.js'
import AuthSession from '../models/AuthSession.js'
import Quotation from '../models/Quotation.js'
import RepairRequest from '../models/RepairRequest.js'
import Review from '../models/Review.js'
import RepairUpdate from '../models/RepairUpdate.js'
import User from '../models/User.js'
import { createApp } from '../src/app.js'
import { createAuthSession } from '../services/authSessionService.js'

const repairInput = {
  deviceCategory: 'laptops',
  brand: 'Lenovo',
  model: 'ThinkPad X1',
  issueCategory: 'battery',
  description: 'The battery drains quickly while the laptop is idle.',
  images: ['https://images.example.com/device.jpg'],
  location: {
    city: 'Springfield',
    region: 'Northside',
    country: 'US',
    postalCode: '01103',
  },
}

const quoteInput = {
  estimatedCost: 125,
  estimatedCompletionDays: 3,
  diagnosis: 'Battery capacity is degraded and needs replacement.',
  proposedSolution: 'Replace the battery and run a charging cycle test.',
  warrantyDays: 90,
}

describe('repair and quotation workflow', () => {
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
      RepairRequest.init(),
      Quotation.init(),
      Review.init(),
      RepairUpdate.init(),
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
      RepairRequest.deleteMany({}),
      Quotation.deleteMany({}),
      Review.deleteMany({}),
      RepairUpdate.deleteMany({}),
      mongoose.connection.db.collection('security_rate_limits').deleteMany({}),
      AuthSession.deleteMany({}),
    ])
  })

  async function registerCustomer(email = 'customer@example.com') {
    registrationIpCounter += 1
    const response = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', `10.0.1.${registrationIpCounter}`)
      .send({ name: 'Repair Customer', email, password: 'secure-password-123' })
    assert.equal(response.status, 201, JSON.stringify(response.body))
    const session = await createAuthSession(response.body.user._id)
    return { token: session.token, user: response.body.user }
  }

  async function registerProvider({
    email = 'provider@example.com',
    categories = ['laptops'],
    areas = ['Northside'],
    verified = true,
  } = {}) {
    registrationIpCounter += 1
    const response = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-For', `10.0.1.${registrationIpCounter}`)
      .send({
        name: 'Repair Provider',
        email,
        password: 'secure-password-123',
        role: 'provider',
        businessName: `${email.split('@')[0]} Repairs`,
        serviceCategories: categories,
        serviceAreas: areas,
      })
    assert.equal(response.status, 201, JSON.stringify(response.body))

    const provider = await Provider.findOne({ owner: response.body.user._id })
    if (verified) {
      provider.verificationStatus = 'verified'
      await provider.save()
    }

    return {
      token: (await createAuthSession(response.body.user._id)).token,
      user: response.body.user,
      provider,
    }
  }

  async function createRepair(customer, changes = {}) {
    const response = await request(app)
      .post('/api/repairs')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ ...repairInput, ...changes })
    assert.equal(response.status, 201, JSON.stringify(response.body))
    return response.body.repair
  }

  async function submitQuote(provider, repairId, changes = {}) {
    return request(app)
      .post(`/api/repairs/${repairId}/quotations`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ ...quoteInput, ...changes })
  }

  it('runs the approved-provider workflow through collection and persists request images', async () => {
    const customer = await registerCustomer()
    const pendingProvider = await registerProvider({
      email: 'pending-provider@example.com',
      verified: false,
    })
    const competingProvider = await registerProvider({
      email: 'competing-provider@example.com',
    })
    const adminUser = await User.create({
      name: 'Platform Admin',
      email: 'admin@example.com',
      password: 'secure-password-456',
      role: 'admin',
    })
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: adminUser.email, password: 'secure-password-456' })
    const adminSession = await createAuthSession(adminUser._id)
    const unauthenticatedRequests = await request(app).get('/api/repairs')

    const repair = await createRepair(customer, {
      title: 'Laptop battery drains quickly',
      images: ['https://images.example.com/workflow-device.jpg'],
    })
    const persistedRepair = await request(app)
      .get(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
    const pendingQuote = await submitQuote(pendingProvider, repair._id)
    const approved = await request(app)
      .patch(`/api/admin/providers/${pendingProvider.provider._id}/verification`)
      .set('Authorization', `Bearer ${adminSession.token}`)
      .send({ decision: 'approve' })
    const openRequests = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${pendingProvider.token}`)
    const selectedQuote = await submitQuote(pendingProvider, repair._id)
    const competingQuote = await submitQuote(competingProvider, repair._id)
    const comparison = await request(app)
      .get(`/api/repairs/${repair._id}/quotations`)
      .set('Authorization', `Bearer ${customer.token}`)
    const accepted = await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${selectedQuote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    const repeatedAcceptance = await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${competingQuote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    const competingStatusUpdate = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${competingProvider.token}`)
      .send({ status: 'REPAIRING' })
    const customerStatusUpdate = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ status: 'REPAIRING' })
    const repairing = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${pendingProvider.token}`)
      .send({ status: 'REPAIRING', note: 'Battery replacement started.' })
    const ready = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${pendingProvider.token}`)
      .send({ status: 'READY', note: 'Battery test passed.' })
    const collected = await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${customer.token}`)
    const history = await request(app)
      .get('/api/repairs/history')
      .set('Authorization', `Bearer ${customer.token}`)

    assert.equal(unauthenticatedRequests.status, 401)
    assert.equal(persistedRepair.status, 200)
    assert.deepEqual(persistedRepair.body.repair.images, ['https://images.example.com/workflow-device.jpg'])
    assert.deepEqual(pendingQuote.status, 403)
    assert.equal(approved.status, 200)
    assert.equal(approved.body.provider.verificationStatus, 'verified')
    assert.deepEqual(openRequests.body.repairs.map((item) => item._id), [repair._id])
    assert.equal(selectedQuote.status, 201)
    assert.equal(competingQuote.status, 201)
    assert.equal(comparison.status, 200)
    assert.equal(comparison.body.quotations.length, 2)
    assert.deepEqual(comparison.body.quotations[0].provider.serviceAreas, ['Northside'])
    assert.equal(comparison.body.quotations[0].provider.verificationStatus, 'verified')
    assert.equal(accepted.status, 200)
    assert.equal(repeatedAcceptance.status, 409)
    assert.equal(competingStatusUpdate.status, 403)
    assert.equal(customerStatusUpdate.status, 403)
    assert.equal(repairing.status, 200)
    assert.equal(ready.status, 200)
    assert.equal(collected.status, 200)
    assert.equal(collected.body.repair.status, 'COLLECTED')
    const storedQuotes = await Quotation.find({ repairRequest: repair._id })
    assert.equal(
      storedQuotes.find((quote) => quote._id.toString() === selectedQuote.body.quotation._id).status,
      'ACCEPTED',
    )
    assert.equal(
      storedQuotes.find((quote) => quote._id.toString() === competingQuote.body.quotation._id).status,
      'CLOSED',
    )
    assert.deepEqual(
      history.body.repairs[0].updates.map((update) => update.toStatus),
      ['REPORTED', 'QUOTED', 'ACCEPTED', 'REPAIRING', 'READY', 'COLLECTED'],
    )
  })

  it('creates customer-owned requests and shows providers only matching open work', async () => {
    const customer = await registerCustomer()
    const otherCustomer = await registerCustomer('other-customer@example.com')
    const laptopProvider = await registerProvider()
    const phoneProvider = await registerProvider({
      email: 'phone-provider@example.com',
      categories: ['smartphones'],
    })
    const outsideAreaProvider = await registerProvider({
      email: 'outside-provider@example.com',
      areas: ['Westside'],
    })
    const pendingProvider = await registerProvider({
      email: 'pending-provider@example.com',
      verified: false,
    })

    const laptopRepair = await createRepair(customer)
    const phoneRepair = await createRepair(customer, {
      deviceCategory: 'smartphones',
      brand: 'Apple',
      model: 'iPhone 15',
      issueCategory: 'screen',
    })

    const ownRequests = await request(app)
      .get('/api/repairs')
      .set('Authorization', `Bearer ${customer.token}`)
    const foreignRequest = await request(app)
      .get(`/api/repairs/${laptopRepair._id}`)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
    const providerRequestList = await request(app)
      .get('/api/repairs')
      .set('Authorization', `Bearer ${laptopProvider.token}`)
    const laptopOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${laptopProvider.token}`)
    const phoneOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${phoneProvider.token}`)
    const outsideOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${outsideAreaProvider.token}`)
    const pendingOpen = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${pendingProvider.token}`)

    assert.equal(ownRequests.status, 200)
    assert.equal(ownRequests.body.repairs.length, 2)
    assert.equal(foreignRequest.status, 404)
    assert.equal(providerRequestList.status, 403)
    assert.deepEqual(laptopOpen.body.repairs.map((repair) => repair._id), [laptopRepair._id])
    assert.deepEqual(phoneOpen.body.repairs.map((repair) => repair._id), [phoneRepair._id])
    assert.equal(outsideOpen.body.repairs.length, 0)
    assert.equal(pendingOpen.status, 403)
    assert.equal(laptopOpen.body.repairs[0].customer, undefined)
    assert.equal(laptopOpen.body.repairs[0].location.postalCode, undefined)
  })

  it('validates repair input and allows editing or cancellation only while eligible', async () => {
    const customer = await registerCustomer()
    const invalid = await request(app)
      .post('/api/repairs')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ ...repairInput, images: ['http://insecure.example.com/image.jpg'] })
    const repair = await createRepair(customer)
    const edited = await request(app)
      .patch(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ description: 'Updated: the battery drains in under an hour.' })
    const cancelled = await request(app)
      .post(`/api/repairs/${repair._id}/cancel`)
      .set('Authorization', `Bearer ${customer.token}`)
    const lateEdit = await request(app)
      .patch(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ brand: 'Different brand' })

    assert.equal(invalid.status, 400)
    assert.equal(edited.status, 200)
    assert.equal(edited.body.repair.description, 'Updated: the battery drains in under an hour.')
    assert.equal(cancelled.status, 200)
    assert.equal(cancelled.body.repair.status, 'CANCELLED')
    assert.equal(lateEdit.status, 409)

    const details = await request(app)
      .get(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
    assert.deepEqual(
      details.body.updates.map((update) => [update.fromStatus, update.toStatus]),
      [[null, 'REPORTED'], ['REPORTED', 'CANCELLED']],
    )
  })

  it('creates verified-provider quotations, blocks duplicates, and scopes comparison', async () => {
    const customer = await registerCustomer()
    const otherCustomer = await registerCustomer('other@example.com')
    const verifiedProvider = await registerProvider()
    const pendingProvider = await registerProvider({
      email: 'pending@example.com',
      verified: false,
    })
    const outsideCategoryProvider = await registerProvider({
      email: 'phone@example.com',
      categories: ['smartphones'],
    })
    const repair = await createRepair(customer)

    const pendingQuote = await submitQuote(pendingProvider, repair._id)
    const outsideCategoryQuote = await submitQuote(outsideCategoryProvider, repair._id)
    const invalidQuote = await submitQuote(verifiedProvider, repair._id, { estimatedCost: -1 })
    const firstQuote = await submitQuote(verifiedProvider, repair._id)
    const duplicateQuote = await submitQuote(verifiedProvider, repair._id)
    const comparison = await request(app)
      .get(`/api/repairs/${repair._id}/quotations`)
      .set('Authorization', `Bearer ${customer.token}`)
    const foreignComparison = await request(app)
      .get(`/api/repairs/${repair._id}/quotations`)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
    const providerComparison = await request(app)
      .get(`/api/repairs/${repair._id}/quotations`)
      .set('Authorization', `Bearer ${verifiedProvider.token}`)
    const providerQuotations = await request(app)
      .get('/api/repairs/my-quotations')
      .set('Authorization', `Bearer ${verifiedProvider.token}`)
    const customerProviderQuotations = await request(app)
      .get('/api/repairs/my-quotations')
      .set('Authorization', `Bearer ${customer.token}`)
    const cancelled = await request(app)
      .post(`/api/repairs/${repair._id}/cancel`)
      .set('Authorization', `Bearer ${customer.token}`)
    const afterCancel = await request(app)
      .get(`/api/repairs/${repair._id}/quotations`)
      .set('Authorization', `Bearer ${customer.token}`)

    assert.equal(pendingQuote.status, 403)
    assert.equal(outsideCategoryQuote.status, 403)
    assert.equal(invalidQuote.status, 400)
    assert.equal(firstQuote.status, 201)
    assert.equal(duplicateQuote.status, 409)
    assert.equal(comparison.status, 200)
    assert.equal(comparison.body.quotations.length, 1)
    assert.equal(comparison.body.quotations[0].provider.owner, undefined)
    assert.equal(foreignComparison.status, 404)
    assert.equal(providerComparison.status, 403)
    assert.equal(providerQuotations.status, 200)
    assert.equal(providerQuotations.body.quotations.length, 1)
    assert.equal(providerQuotations.body.quotations[0].repairRequest._id, repair._id)
    assert.equal(customerProviderQuotations.status, 403)
    assert.equal(cancelled.body.repair.status, 'CANCELLED')
    assert.equal(afterCancel.body.quotations[0].status, 'CLOSED')
  })

  it('blocks quote acceptance and progress after provider verification is revoked', async () => {
    const customer = await registerCustomer()
    const provider = await registerProvider()
    const repair = await createRepair(customer)
    const quotation = await submitQuote(provider, repair._id)
    assert.equal(quotation.status, 201)

    await Provider.updateOne(
      { _id: provider.provider._id },
      { $set: { verificationStatus: 'rejected' } },
    )

    const acceptance = await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${quotation.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    assert.equal(acceptance.status, 403)
    assert.equal(acceptance.body.error.code, 'PROVIDER_NOT_VERIFIED')

    const secondRepair = await createRepair(customer, { title: 'Second battery issue' })
    await Provider.updateOne(
      { _id: provider.provider._id },
      { $set: { verificationStatus: 'verified' } },
    )
    const secondQuote = await submitQuote(provider, secondRepair._id)
    const accepted = await request(app)
      .post(`/api/repairs/${secondRepair._id}/quotations/${secondQuote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    assert.equal(accepted.status, 200)

    await Provider.updateOne(
      { _id: provider.provider._id },
      { $set: { verificationStatus: 'rejected' } },
    )
    const progress = await request(app)
      .patch(`/api/repairs/${secondRepair._id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'REPAIRING' })

    assert.equal(progress.status, 403)
    assert.equal(progress.body.error.code, 'PROVIDER_NOT_VERIFIED')
  })

  it('accepts only one quotation under concurrent attempts and closes competitors', async () => {
    const customer = await registerCustomer()
    const firstProvider = await registerProvider()
    const secondProvider = await registerProvider({
      email: 'second-provider@example.com',
      areas: ['Northside'],
    })
    const otherCustomer = await registerCustomer('other@example.com')
    const repair = await createRepair(customer)
    const firstQuote = await submitQuote(firstProvider, repair._id, { estimatedCost: 100 })
    const secondQuote = await submitQuote(secondProvider, repair._id, { estimatedCost: 140 })
    assert.equal(firstQuote.status, 201)
    assert.equal(secondQuote.status, 201)

    const unauthorizedAccept = await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${firstQuote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
    assert.equal(unauthorizedAccept.status, 404)

    const attempts = await Promise.all([
      request(app)
        .post(`/api/repairs/${repair._id}/quotations/${firstQuote.body.quotation._id}/accept`)
        .set('Authorization', `Bearer ${customer.token}`),
      request(app)
        .post(`/api/repairs/${repair._id}/quotations/${secondQuote.body.quotation._id}/accept`)
        .set('Authorization', `Bearer ${customer.token}`),
    ])

    assert.deepEqual(attempts.map((result) => result.status).sort(), [200, 409])

    const winner = attempts.find((result) => result.status === 200).body
    const storedRepair = await RepairRequest.findById(repair._id)
    const storedQuotes = await Quotation.find({ repairRequest: repair._id })
    assert.equal(storedRepair.status, 'ACCEPTED')
    assert.equal(storedRepair.acceptedQuotation.toString(), winner.quotation._id)
    assert.equal(storedRepair.selectedProvider.toString(), winner.quotation.provider.toString())
    assert.equal(storedQuotes.filter((quote) => quote.status === 'ACCEPTED').length, 1)
    assert.equal(storedQuotes.filter((quote) => quote.status === 'CLOSED').length, 1)
  })

  it('enforces lifecycle permissions, records chronological status updates, and confirms collection', async () => {
    const customer = await registerCustomer()
    const otherCustomer = await registerCustomer('other-customer@example.com')
    const selectedProvider = await registerProvider()
    const otherProvider = await registerProvider({ email: 'other-provider@example.com' })
    const repair = await createRepair(customer)
    const quotation = await submitQuote(selectedProvider, repair._id)
    const accepted = await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${quotation.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    assert.equal(accepted.status, 200)
    const assignedToSelected = await request(app)
      .get('/api/repairs/assigned')
      .set('Authorization', `Bearer ${selectedProvider.token}`)
    const assignedToOther = await request(app)
      .get('/api/repairs/assigned')
      .set('Authorization', `Bearer ${otherProvider.token}`)
    assert.equal(assignedToSelected.body.repairs.length, 1)
    assert.equal(assignedToSelected.body.repairs[0].customer, undefined)
    assert.equal(assignedToSelected.body.repairs[0].acceptedQuotation.estimatedCost, quoteInput.estimatedCost)
    assert.equal(assignedToOther.body.repairs.length, 0)

    const otherProviderProgress = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${otherProvider.token}`)
      .send({ status: 'REPAIRING' })
    const customerProgress = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ status: 'REPAIRING' })
    const invalidSkip = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${selectedProvider.token}`)
      .send({ status: 'READY' })
    const earlyCollection = await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${customer.token}`)
    const repairing = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${selectedProvider.token}`)
      .send({ status: 'REPAIRING', note: 'Replacement part installed.' })
    const ready = await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${selectedProvider.token}`)
      .send({ status: 'READY', note: 'Repair tested and ready for collection.' })
    const foreignCollection = await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
    const providerCollection = await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${selectedProvider.token}`)
    const collected = await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ note: 'Collected from the repair shop.' })

    assert.equal(otherProviderProgress.status, 403)
    assert.equal(customerProgress.status, 403)
    assert.equal(invalidSkip.status, 409)
    assert.equal(earlyCollection.status, 409)
    assert.equal(repairing.status, 200)
    assert.equal(ready.status, 200)
    assert.equal(foreignCollection.status, 404)
    assert.equal(providerCollection.status, 403)
    assert.equal(collected.status, 200)
    assert.equal(collected.body.repair.status, 'COLLECTED')

    const details = await request(app)
      .get(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
    const customerHistory = await request(app)
      .get('/api/repairs/history')
      .set('Authorization', `Bearer ${customer.token}`)
    const providerHistory = await request(app)
      .get('/api/repairs/history')
      .set('Authorization', `Bearer ${selectedProvider.token}`)
    const otherProviderHistory = await request(app)
      .get('/api/repairs/history')
      .set('Authorization', `Bearer ${otherProvider.token}`)

    assert.deepEqual(
      details.body.updates.map((update) => update.toStatus),
      ['REPORTED', 'QUOTED', 'ACCEPTED', 'REPAIRING', 'READY', 'COLLECTED'],
    )
    assert.deepEqual(
      details.body.repair.selectedProvider.serviceAreas,
      ['Northside'],
    )
    assert.equal(details.body.updates[3].note, 'Replacement part installed.')
    assert.equal(details.body.updates[5].note, 'Collected from the repair shop.')
    assert.equal(customerHistory.body.repairs[0].status, 'COLLECTED')
    assert.equal(customerHistory.body.repairs[0].updates.length, 6)
    assert.equal(providerHistory.body.repairs.length, 1)
    assert.equal(otherProviderHistory.body.repairs.length, 0)
    const assignedAfterCollection = await request(app)
      .get('/api/repairs/assigned')
      .set('Authorization', `Bearer ${selectedProvider.token}`)
    assert.equal(assignedAfterCollection.body.repairs.length, 0)
  })

  it('lets customers manage only their profile and snapshots saved or custom repair addresses privately', async () => {
    const customer = await registerCustomer()
    const otherCustomer = await registerCustomer('other-address@example.com')
    const provider = await registerProvider()
    const address = {
      houseBuilding: '14 Cedar House',
      streetArea: 'Northside Lane',
      city: 'Springfield',
      state: 'Northside',
      country: 'US',
      pinCode: '01103',
      landmark: 'Near the library',
    }

    const anonymousProfile = await request(app).get('/api/profile')
    const initialProfile = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${customer.token}`)
    const savedProfile = await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ name: 'Updated Customer', savedAddress: address })
    const providerProfile = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${provider.token}`)
    const protectedFields = await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ role: 'admin', verificationStatus: 'verified' })
    const otherProfile = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${otherCustomer.token}`)
    const otherProfileEdit = await request(app)
      .patch(`/api/profile/${customer.user._id}`)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
      .send({ name: 'Attempted edit' })
    const savedRepair = await createRepair(customer, {
      location: {
        city: address.city,
        region: address.state,
        country: address.country,
        postalCode: address.pinCode,
        houseBuilding: address.houseBuilding,
        streetArea: address.streetArea,
        landmark: address.landmark,
      },
    })
    const changedAddress = { ...address, houseBuilding: '99 New Address' }
    await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ savedAddress: changedAddress })
    const savedRepairDetails = await request(app)
      .get(`/api/repairs/${savedRepair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)
    const customRepair = await createRepair(customer, {
      location: {
        city: 'Springfield',
        region: 'Northside',
        country: 'US',
        houseBuilding: '2 Custom Court',
        streetArea: 'Repair Street',
      },
    })
    const openRequests = await request(app)
      .get('/api/repairs/open')
      .set('Authorization', `Bearer ${provider.token}`)
    const quote = await submitQuote(provider, savedRepair._id)
    const accepted = await request(app)
      .post(`/api/repairs/${savedRepair._id}/quotations/${quote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    const assigned = await request(app)
      .get('/api/repairs/assigned')
      .set('Authorization', `Bearer ${provider.token}`)

    assert.equal(anonymousProfile.status, 401)
    assert.equal(providerProfile.status, 403)
    assert.equal(initialProfile.status, 200)
    assert.equal(initialProfile.body.user.savedAddress, null)
    assert.equal(savedProfile.status, 200)
    assert.deepEqual(savedProfile.body.user.savedAddress, address)
    assert.equal(savedProfile.body.user.role, 'customer')
    assert.equal(protectedFields.status, 400)
    assert.equal(otherProfile.status, 200)
    assert.equal(otherProfile.body.user.savedAddress, null)
    assert.equal(otherProfileEdit.status, 404)
    assert.equal(savedRepairDetails.body.repair.location.houseBuilding, address.houseBuilding)
    assert.equal(savedRepairDetails.body.repair.location.streetArea, address.streetArea)
    assert.equal(customRepair.location.houseBuilding, '2 Custom Court')
    assert.equal(openRequests.status, 200)
    assert.equal(openRequests.body.repairs.length, 2)
    assert.equal(openRequests.body.repairs[0].location.houseBuilding, undefined)
    assert.equal(openRequests.body.repairs[0].location.streetArea, undefined)
    assert.equal(accepted.status, 200)
    assert.equal(assigned.body.repairs[0].location.houseBuilding, address.houseBuilding)
    assert.notEqual(savedRepairDetails.body.repair.location.houseBuilding, changedAddress.houseBuilding)
  })

  it('reverse-geocodes explicit coordinate lookups for customers without returning coordinates', async () => {
    const customer = await registerCustomer()
    const provider = await registerProvider()
    const originalFetch = globalThis.fetch
    const coordinates = { latitude: 42.12345, longitude: -71.54321 }
    let requestUrl
    let requestHeaders
    let remoteRequests = 0

    globalThis.fetch = async (url, options) => {
      requestUrl = new URL(url)
      requestHeaders = options.headers
      remoteRequests += 1
      return {
        ok: true,
        json: async () => ({
          address: {
            house_number: '18',
            road: 'Maple Street',
            city: 'Springfield',
            state: 'Massachusetts',
            country: 'United States',
            postcode: '01103',
          },
        }),
      }
    }

    try {
      const anonymous = await request(app)
        .post('/api/profile/reverse-geocode')
        .send(coordinates)
      const providerLookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${provider.token}`)
        .send(coordinates)
      const invalidCoordinates = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ ...coordinates, latitude: 91 })
      const lookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${customer.token}`)
        .send(coordinates)
      const cachedLookup = await request(app)
        .post('/api/profile/reverse-geocode')
        .set('Authorization', `Bearer ${customer.token}`)
        .send(coordinates)

      assert.equal(anonymous.status, 401)
      assert.equal(providerLookup.status, 200)
      assert.equal(invalidCoordinates.status, 400)
      assert.equal(lookup.status, 200)
      assert.deepEqual(lookup.body.address, {
        houseBuilding: '18',
        streetArea: 'Maple Street',
        locality: '',
        city: 'Springfield',
        state: 'Massachusetts',
        country: 'United States',
        pinCode: '01103',
        landmark: '',
      })
      assert.equal(lookup.body.latitude, undefined)
      assert.equal(lookup.body.longitude, undefined)
      assert.equal(lookup.body.attribution.url, 'https://www.openstreetmap.org/copyright')
      assert.equal(requestUrl.hostname, 'nominatim.openstreetmap.org')
      assert.equal(requestUrl.searchParams.get('lat'), String(coordinates.latitude))
      assert.equal(requestUrl.searchParams.get('lon'), String(coordinates.longitude))
      assert.match(requestHeaders['User-Agent'], /^FixForward\/1\.0/)
      assert.equal(cachedLookup.status, 200)
      assert.equal(remoteRequests, 1)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('accepts one valid review only from the customer of a collected repair and aggregates stored ratings', async () => {
    const customer = await registerCustomer()
    const otherCustomer = await registerCustomer('review-other@example.com')
    const provider = await registerProvider()
    const repair = await createRepair(customer)
    const quote = await submitQuote(provider, repair._id)
    const reviewPath = `/api/repairs/${repair._id}/reviews`
    const beforeCollection = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ rating: 5 })
    const foreignReview = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${otherCustomer.token}`)
      .send({ rating: 5 })
    const providerReview = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ rating: 5 })
    const invalidRatings = await Promise.all([0, 6, 2.5].map((rating) =>
      request(app)
        .post(reviewPath)
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ rating }),
    ))
    const attemptedProviderOverride = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ rating: 5, provider: new mongoose.Types.ObjectId().toString() })

    await request(app)
      .post(`/api/repairs/${repair._id}/quotations/${quote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'REPAIRING' })
    await request(app)
      .patch(`/api/repairs/${repair._id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'READY' })
    await request(app)
      .post(`/api/repairs/${repair._id}/collection`)
      .set('Authorization', `Bearer ${customer.token}`)

    const createdReview = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ rating: 2, comment: 'Quick and careful repair.' })
    const duplicateReview = await request(app)
      .post(reviewPath)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ rating: 5 })
    const detail = await request(app)
      .get(`/api/repairs/${repair._id}`)
      .set('Authorization', `Bearer ${customer.token}`)

    assert.equal(beforeCollection.status, 409)
    assert.equal(foreignReview.status, 404)
    assert.equal(providerReview.status, 403)
    assert.deepEqual(invalidRatings.map((response) => response.status), [400, 400, 400])
    assert.equal(attemptedProviderOverride.status, 400)
    assert.equal(createdReview.status, 201)
    assert.equal(createdReview.body.review.provider, provider.provider._id.toString())
    assert.equal(duplicateReview.status, 409)
    assert.equal(detail.body.review.rating, 2)

    const secondRepair = await createRepair(customer, { title: 'Second completed repair' })
    const secondQuote = await submitQuote(provider, secondRepair._id)
    await request(app)
      .post(`/api/repairs/${secondRepair._id}/quotations/${secondQuote.body.quotation._id}/accept`)
      .set('Authorization', `Bearer ${customer.token}`)
    await request(app)
      .patch(`/api/repairs/${secondRepair._id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'REPAIRING' })
    await request(app)
      .patch(`/api/repairs/${secondRepair._id}/status`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ status: 'READY' })
    await request(app)
      .post(`/api/repairs/${secondRepair._id}/collection`)
      .set('Authorization', `Bearer ${customer.token}`)
    await request(app)
      .post(`/api/repairs/${secondRepair._id}/reviews`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ rating: 4 })
    const quotations = await request(app)
      .get(`/api/repairs/${secondRepair._id}/quotations`)
      .set('Authorization', `Bearer ${customer.token}`)
    const providerProfile = await request(app)
      .get('/api/providers/profile')
      .set('Authorization', `Bearer ${provider.token}`)

    assert.deepEqual(quotations.body.quotations[0].provider.rating, { average: 3, count: 2 })
    assert.deepEqual(providerProfile.body.provider.rating, { average: 3, count: 2 })
  })
})
