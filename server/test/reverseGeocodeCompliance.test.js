import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { after, before, beforeEach, describe, it } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { connectDatabase } from '../config/db.js'
import {
  getReverseGeocodeAttribution,
  reverseGeocode,
} from '../services/reverseGeocodeService.js'

describe('Nominatim compliance controls', () => {
  let database
  let originalFetch
  let originalEnvironment

  before(async () => {
    database = await MongoMemoryServer.create()
    await connectDatabase(database.getUri())
  })

  after(async () => {
    globalThis.fetch = originalFetch
    if (originalEnvironment) {
      const environmentKeys = {
        providerUrl: 'GEOCODING_PROVIDER_URL',
        apiKey: 'GEOCODING_API_KEY',
        apiKeyParameter: 'GEOCODING_API_KEY_PARAM',
        attributionLabel: 'GEOCODING_ATTRIBUTION_LABEL',
        attributionUrl: 'GEOCODING_ATTRIBUTION_URL',
        contactEmail: 'GEOCODING_CONTACT_EMAIL',
      }
      for (const [property, key] of Object.entries(environmentKeys)) {
        if (originalEnvironment[property] === undefined) {
          delete process.env[key]
        } else {
          process.env[key] = originalEnvironment[property]
        }
      }
    }
    await mongoose.disconnect()
    await database.stop()
  })

  beforeEach(async () => {
    if (!originalFetch) originalFetch = globalThis.fetch
    if (!originalEnvironment) {
      originalEnvironment = {
        providerUrl: process.env.GEOCODING_PROVIDER_URL,
        apiKey: process.env.GEOCODING_API_KEY,
        apiKeyParameter: process.env.GEOCODING_API_KEY_PARAM,
        attributionLabel: process.env.GEOCODING_ATTRIBUTION_LABEL,
        attributionUrl: process.env.GEOCODING_ATTRIBUTION_URL,
        contactEmail: process.env.GEOCODING_CONTACT_EMAIL,
      }
    }
    delete process.env.GEOCODING_PROVIDER_URL
    delete process.env.GEOCODING_API_KEY
    delete process.env.GEOCODING_API_KEY_PARAM
    delete process.env.GEOCODING_ATTRIBUTION_LABEL
    delete process.env.GEOCODING_ATTRIBUTION_URL
    delete process.env.GEOCODING_CONTACT_EMAIL
    await Promise.all([
      mongoose.connection.db.collection('nominatim_rate_limits').deleteMany({}),
      mongoose.connection.db.collection('nominatim_cache').deleteMany({}),
    ])
  })

  function mockAddressResponse() {
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({
        address: {
          house_number: '10',
          road: 'Main Road',
          neighbourhood: 'Anandnagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          postcode: '560024',
        },
      }),
    }
  }

  it('uses a shared one-request-per-second reservation and caches identical coordinates', async () => {
    const requestTimes = []
    let requestCount = 0
    globalThis.fetch = async () => {
      requestTimes.push(Date.now())
      requestCount += 1
      return mockAddressResponse()
    }

    const startedAt = Date.now()
    await Promise.all([
      reverseGeocode(12.9716, 77.5946),
      reverseGeocode(12.9717, 77.5947),
    ])
    const elapsed = Date.now() - startedAt

    assert.equal(requestCount, 2)
    assert.ok(requestTimes[1] - requestTimes[0] >= 900)
    assert.ok(elapsed >= 900)

    await reverseGeocode(12.9716, 77.5946)
    assert.equal(requestCount, 2)

    const cacheDocument = await mongoose.connection.db
      .collection('nominatim_cache')
      .findOne({})
    assert.equal(cacheDocument.key.length, 64)
    assert.equal(JSON.stringify(cacheDocument).includes('12.9716'), false)
    assert.equal(JSON.stringify(cacheDocument).includes('77.5946'), false)
  })

  it('allows backend provider switching without frontend changes', async () => {
    process.env.GEOCODING_PROVIDER_URL = 'https://example.test/reverse'
    process.env.GEOCODING_API_KEY = 'server-only-key'
    process.env.GEOCODING_API_KEY_PARAM = 'api_key'
    process.env.GEOCODING_ATTRIBUTION_LABEL = 'Example geocoder'
    process.env.GEOCODING_ATTRIBUTION_URL = 'https://example.test/copyright'
    let requestedUrl
    let requestedHeaders
    globalThis.fetch = async (url, options) => {
      requestedUrl = new URL(url)
      requestedHeaders = options.headers
      return mockAddressResponse()
    }

    await reverseGeocode(13.12345, 77.12345)

    assert.equal(requestedUrl.hostname, 'example.test')
    assert.equal(requestedUrl.searchParams.get('api_key'), 'server-only-key')
    assert.match(requestedHeaders['User-Agent'], /^FixForward\/1\.0/)
    assert.deepEqual(getReverseGeocodeAttribution(), {
      label: 'Example geocoder',
      url: 'https://example.test/copyright',
    })
  })

  it('handles 403, 429 with Retry-After, and 5xx without caching failures', async () => {
    const attempts = [
      { status: 429, headers: { get: (name) => name === 'retry-after' ? '2' : null }, code: 'GEOCODING_RATE_LIMITED' },
      { status: 403, headers: { get: () => null }, code: 'GEOCODING_FORBIDDEN' },
      { status: 503, headers: { get: () => null }, code: 'GEOCODING_UNAVAILABLE' },
    ]

    for (const [index, attempt] of attempts.entries()) {
      await mongoose.connection.db.collection('nominatim_rate_limits').deleteMany({})
      globalThis.fetch = async () => ({
        ok: false,
        status: attempt.status,
        headers: attempt.headers,
      })
      let error
      try {
        await reverseGeocode(14.1 + index / 100, 77.1 + index / 100)
      } catch (caught) {
        error = caught
      }
      assert.equal(error?.code, attempt.code)

      const state = await mongoose.connection.db
        .collection('nominatim_rate_limits')
        .findOne({ key: 'global' })
      assert.ok(state.cooldownUntil.getTime() > Date.now())
      if (attempt.status === 429) {
        assert.ok(state.cooldownUntil.getTime() >= Date.now() + 1900)
      }

      const cacheDocument = await mongoose.connection.db
        .collection('nominatim_cache')
        .findOne({ key: { $exists: true } })
      assert.equal(cacheDocument, null)
    }
  })
})
