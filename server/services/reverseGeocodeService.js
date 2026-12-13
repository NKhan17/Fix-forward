import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import AppError from '../utils/AppError.js'

const applicationUserAgent = 'FixForward/1.0 (https://github.com/NKhan17/Fix-forward)'
const defaultProviderUrl = 'https://nominatim.openstreetmap.org/reverse'
const cacheDurationMs = 24 * 60 * 60 * 1000
const minimumRequestIntervalMs = 1000
const inFlightLookups = new Map()
let indexesPromise

function getDatabaseCollection(name) {
  if (!mongoose.connection.db) {
    throw new AppError('Address lookup is unavailable. Please try again or enter the address manually.', 503, 'GEOCODING_UNAVAILABLE')
  }
  return mongoose.connection.db.collection(name)
}

async function ensureIndexes() {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      getDatabaseCollection('nominatim_rate_limits').createIndex({ key: 1 }, { unique: true }),
      getDatabaseCollection('nominatim_cache').createIndex({ key: 1 }, { unique: true }),
      getDatabaseCollection('nominatim_cache').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ])
  }
  await indexesPromise
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

function getCacheKey(latitude, longitude) {
  const roundedCoordinates = `${latitude.toFixed(5)},${longitude.toFixed(5)}`
  return createHash('sha256').update(roundedCoordinates).digest('hex')
}

async function readCachedAddress(key) {
  const cache = getDatabaseCollection('nominatim_cache')
  const cached = await cache.findOne({
    key,
    expiresAt: { $gt: new Date() },
  })
  return cached?.address
}

async function cacheResult(key, address) {
  const cache = getDatabaseCollection('nominatim_cache')
  await cache.updateOne(
    { key },
    {
      $set: {
        address,
        expiresAt: new Date(Date.now() + cacheDurationMs),
      },
    },
    { upsert: true },
  )
}

async function reserveGlobalRequestSlot() {
  await ensureIndexes()
  const collection = getDatabaseCollection('nominatim_rate_limits')
  const now = Date.now()
  const state = await collection.findOne({ key: 'global' })

  if (state?.cooldownUntil && state.cooldownUntil.getTime() > now) {
    const retryAfterSeconds = Math.ceil((state.cooldownUntil.getTime() - now) / 1000)
    throw new AppError(
      `Address lookup is temporarily rate-limited. Please try again in ${retryAfterSeconds} seconds or enter the address manually.`,
      429,
      'GEOCODING_RATE_LIMITED',
    )
  }

  const nextAllowedAt = state?.nextAllowedAt?.getTime() ?? 0
  if (nextAllowedAt > now) {
    const waitMilliseconds = nextAllowedAt - now
    if (waitMilliseconds > minimumRequestIntervalMs * 15) {
      throw new AppError(
        'Address lookup is busy. Please try again or enter the address manually.',
        429,
        'GEOCODING_RATE_LIMITED',
      )
    }
    await sleep(waitMilliseconds)
    return reserveGlobalRequestSlot()
  }

  const acquired = await collection.findOneAndUpdate(
    { key: 'global', nextAllowedAt: { $lte: new Date(now) } },
    { $set: { nextAllowedAt: new Date(now + minimumRequestIntervalMs) } },
    { returnDocument: 'after' },
  )
  if (acquired) return

  const inserted = await collection.updateOne(
    { key: 'global' },
    { $setOnInsert: { nextAllowedAt: new Date(now + minimumRequestIntervalMs) } },
    { upsert: true },
  )
  if (inserted.upsertedCount === 1) return

  return reserveGlobalRequestSlot()
}

async function setGlobalCooldown(milliseconds) {
  await ensureIndexes()
  const collection = getDatabaseCollection('nominatim_rate_limits')
  const cooldownUntil = new Date(Date.now() + milliseconds)
  await collection.updateOne(
    { key: 'global' },
    {
      $max: {
        cooldownUntil,
        nextAllowedAt: cooldownUntil,
      },
    },
    { upsert: true },
  )
}

function parseRetryAfter(response) {
  const value = response.headers.get('retry-after')
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000
  }
  const retryDate = Date.parse(value)
  if (!Number.isNaN(retryDate)) {
    return Math.max(0, retryDate - Date.now())
  }
  return null
}

function getProviderConfig() {
  const providerUrl = process.env.GEOCODING_PROVIDER_URL || defaultProviderUrl
  const apiKey = process.env.GEOCODING_API_KEY?.trim()
  const apiKeyParameter = process.env.GEOCODING_API_KEY_PARAM?.trim() || 'key'
  return {
    providerUrl,
    apiKey,
    apiKeyParameter,
    attributionLabel:
      process.env.GEOCODING_ATTRIBUTION_LABEL?.trim() || '© OpenStreetMap contributors',
    attributionUrl:
      process.env.GEOCODING_ATTRIBUTION_URL?.trim() || 'https://www.openstreetmap.org/copyright',
  }
}

function getUserAgent() {
  const contact = process.env.GEOCODING_CONTACT_EMAIL?.trim()
  return contact
    ? `${applicationUserAgent}; ${contact}`
    : applicationUserAgent
}

export function getReverseGeocodeAttribution() {
  const { attributionLabel, attributionUrl } = getProviderConfig()
  return { label: attributionLabel, url: attributionUrl }
}

function firstAddressValue(address, fields) {
  for (const field of fields) {
    const value = address[field]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function normalizeAddress(address) {
  if (!address || typeof address !== 'object') {
    throw new AppError('No readable address was found for this location', 404, 'ADDRESS_NOT_FOUND')
  }

  return {
    houseBuilding: firstAddressValue(address, ['house_number', 'building', 'house_name']),
    streetArea: firstAddressValue(address, [
      'road',
      'pedestrian',
      'residential',
    ]),
    locality: firstAddressValue(address, [
      'neighbourhood',
      'suburb',
      'city_district',
    ]),
    city: firstAddressValue(address, ['city', 'town', 'village', 'municipality', 'hamlet']),
    state: firstAddressValue(address, ['state', 'province', 'region', 'state_district']),
    country: firstAddressValue(address, ['country']),
    pinCode: firstAddressValue(address, ['postcode']),
    landmark: '',
  }
}

async function fetchAddress(latitude, longitude) {
  await reserveGlobalRequestSlot()
  const { providerUrl, apiKey, apiKeyParameter } = getProviderConfig()
  let url
  try {
    url = new URL(providerUrl)
  } catch {
    throw new AppError(
      'The configured address provider URL is invalid. Please enter the address manually.',
      503,
      'GEOCODING_CONFIG_INVALID',
    )
  }
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('zoom', '18')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))
  if (apiKey) url.searchParams.set(apiKeyParameter, apiKey)

  let response
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': getUserAgent(),
      },
      signal: AbortSignal.timeout(8000),
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const failure = new AppError('Address lookup timed out. Please try again or enter the address manually.', 504, 'GEOCODING_TIMEOUT')
      failure.cause = error
      throw failure
    }
    const failure = new AppError('Address lookup is unavailable. Please try again or enter the address manually.', 502, 'GEOCODING_UNAVAILABLE')
    failure.cause = error
    throw failure
  }

  if (response.status === 403) {
    await setGlobalCooldown(parseRetryAfter(response) ?? 60 * 1000)
    throw new AppError(
      'Address lookup was denied by the configured provider. Please enter the address manually.',
      403,
      'GEOCODING_FORBIDDEN',
    )
  }

  if (response.status === 429) {
    const retryAfter = parseRetryAfter(response)
    await setGlobalCooldown(retryAfter ?? 60 * 1000)
    throw new AppError(
      'Address lookup is temporarily rate-limited. Please try again later or enter the address manually.',
      429,
      'GEOCODING_RATE_LIMITED',
    )
  }

  if (response.status >= 500) {
    await setGlobalCooldown(parseRetryAfter(response) ?? 5 * 1000)
    throw new AppError(
      'Address lookup is unavailable. Please try again or enter the address manually.',
      502,
      'GEOCODING_UNAVAILABLE',
    )
  }

  if (!response.ok) {
    throw new AppError(
      'Address lookup was rejected by the configured provider. Please enter the address manually.',
      502,
      'GEOCODING_UNAVAILABLE',
    )
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new AppError('Address lookup returned an unreadable response. Please enter the address manually.', 502, 'GEOCODING_INVALID_RESPONSE')
  }

  return normalizeAddress(result?.address)
}

export async function reverseGeocode(latitude, longitude) {
  await ensureIndexes()
  const cacheKey = getCacheKey(latitude, longitude)
  const cached = await readCachedAddress(cacheKey)
  if (cached) return cached

  const pending = inFlightLookups.get(cacheKey)
  if (pending) return pending

  const lookup = fetchAddress(
    Number(latitude.toFixed(5)),
    Number(longitude.toFixed(5)),
  )
    .then(async (address) => {
      await cacheResult(cacheKey, address)
      return address
    })
    .finally(() => {
      inFlightLookups.delete(cacheKey)
    })
  inFlightLookups.set(cacheKey, lookup)
  return lookup
}
