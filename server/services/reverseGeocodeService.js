import AppError from '../utils/AppError.js'

const userAgent = 'FixForward/1.0 (https://github.com/NKhan17/Fix-forward)'
const cacheDurationMs = 24 * 60 * 60 * 1000
const maxCacheEntries = 500
const minimumRequestIntervalMs = 1000
const resultCache = new Map()
const inFlightLookups = new Map()
let lastRemoteRequestAt = 0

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

function cacheResult(key, address) {
  if (resultCache.size >= maxCacheEntries) {
    const oldestKey = resultCache.keys().next().value
    resultCache.delete(oldestKey)
  }
  resultCache.set(key, { address, expiresAt: Date.now() + cacheDurationMs })
}

async function fetchAddress(latitude, longitude) {
  if (Date.now() - lastRemoteRequestAt < minimumRequestIntervalMs) {
    throw new AppError(
      'Address lookup is briefly rate-limited. Please wait a moment or enter the address manually.',
      429,
      'GEOCODING_RATE_LIMITED',
    )
  }

  lastRemoteRequestAt = Date.now()
  const url = new URL('https://nominatim.openstreetmap.org/reverse')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('zoom', '18')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))

  let response
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': userAgent,
      },
      signal: AbortSignal.timeout(8000),
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError('Address lookup timed out. Please try again or enter the address manually.', 504, 'GEOCODING_TIMEOUT')
    }
    throw new AppError('Address lookup is unavailable. Please try again or enter the address manually.', 502, 'GEOCODING_UNAVAILABLE')
  }

  if (!response.ok) {
    throw new AppError('Address lookup is unavailable. Please try again or enter the address manually.', 502, 'GEOCODING_UNAVAILABLE')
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
  const cacheKey = `${latitude.toFixed(5)},${longitude.toFixed(5)}`
  const cached = resultCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return cached.address
  if (cached) resultCache.delete(cacheKey)

  const pending = inFlightLookups.get(cacheKey)
  if (pending) return pending

  const lookup = fetchAddress(latitude, longitude)
    .then((address) => {
      cacheResult(cacheKey, address)
      return address
    })
    .finally(() => {
      inFlightLookups.delete(cacheKey)
    })
  inFlightLookups.set(cacheKey, lookup)
  return lookup
}
