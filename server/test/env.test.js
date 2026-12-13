import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { loadConfig } from '../config/env.js'

const validProductionEnvironment = {
  NODE_ENV: 'production',
  PORT: '10000',
  CLIENT_URL: 'https://fixforward.example',
  MONGODB_URI: 'mongodb+srv://user:password@cluster.example/fixforward',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
  JWT_EXPIRES_IN: '7d',
  COOKIE_SAME_SITE: 'none',
  CLOUDINARY_CLOUD_NAME: 'example-cloud',
  CLOUDINARY_API_KEY: 'example-key',
  CLOUDINARY_API_SECRET: 'example-secret',
}

describe('server environment configuration', () => {
  it('accepts complete production settings and normalizes port values', () => {
    const config = loadConfig(validProductionEnvironment)

    assert.equal(config.nodeEnv, 'production')
    assert.equal(config.port, 10000)
    assert.equal(config.clientUrl, 'https://fixforward.example')
    assert.deepEqual(config.clientUrls, ['https://fixforward.example'])
    assert.equal(config.cookieSameSite, 'none')
  })

  it('accepts a strict comma-separated production CORS allowlist', () => {
    const config = loadConfig({
      ...validProductionEnvironment,
      CLIENT_URL: 'https://fixforward.example, https://preview.fixforward.example',
    })
    assert.deepEqual(config.clientUrls, [
      'https://fixforward.example',
      'https://preview.fixforward.example',
    ])
  })

  it('rejects invalid JWT settings and non-origin client URLs', () => {
    assert.throws(() => loadConfig({
      ...validProductionEnvironment,
      JWT_SECRET: 'short',
    }), /JWT_SECRET/)
    assert.throws(() => loadConfig({
      ...validProductionEnvironment,
      CLIENT_URL: 'https://fixforward.example/dashboard',
    }), /CLIENT_URL/)
  })

  it('requires HTTPS and all Cloudinary values in production', () => {
    assert.throws(() => loadConfig({
      ...validProductionEnvironment,
      CLIENT_URL: 'http://fixforward.example',
    }), /CLIENT_URL/)
    assert.throws(() => loadConfig({
      ...validProductionEnvironment,
      CLOUDINARY_API_SECRET: '',
    }), /CLOUDINARY_API_SECRET/)
  })

  it('allows Cloudinary to remain unset in development but rejects partial configuration', () => {
    const config = loadConfig({
      MONGODB_URI: 'mongodb://localhost:27017/fixforward',
      JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
      CLOUDINARY_CLOUD_NAME: '',
      CLOUDINARY_API_KEY: '',
      CLOUDINARY_API_SECRET: '',
    })

    assert.equal(config.nodeEnv, 'development')
    assert.throws(() => loadConfig({
      MONGODB_URI: 'mongodb://localhost:27017/fixforward',
      JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
      CLOUDINARY_CLOUD_NAME: 'example-cloud',
    }), /CLOUDINARY_API_SECRET/)
  })
})
