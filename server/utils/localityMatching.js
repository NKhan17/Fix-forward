const localityAliases = new Map([
  ['anand nagar', 'anandnagar'],
])

function normalizeSeparatorText(value) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function normalizeLocality(value) {
  if (typeof value !== 'string') return ''
  const separated = normalizeSeparatorText(value)
  const canonical = localityAliases.get(separated) ?? separated
  return canonical.replace(/\s+/g, '')
}

export function normalizePinCode(value) {
  if (typeof value !== 'string') return ''
  return value.toLocaleUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function normalizeServiceAreaValues(values = []) {
  return [
    ...new Set(
      values
        .flatMap((value) => typeof value === 'string' ? value.split(',') : [])
        .map((value) => normalizeLocality(value))
        .filter(Boolean),
    ),
  ]
}

export function normalizePinCodeValues(values = []) {
  return [
    ...new Set(values.map((value) => normalizePinCode(value)).filter(Boolean)),
  ]
}

export function extractAddressComponents(location = {}) {
  const city = normalizeLocality(location.city)
  const components = []
  const fields = ['houseBuilding', 'streetArea', 'region', 'landmark']

  for (const field of fields) {
    const value = location[field]
    if (typeof value !== 'string') continue

    for (const segment of value.split(',')) {
      const display = segment.trim()
      const normalized = normalizeLocality(display)
      if (!normalized) continue
      if (field === 'region' && normalized === city) continue
      components.push({ display, normalized })
    }
  }

  return components
}

export function localitiesEquivalent(first, second) {
  const normalizedFirst = normalizeLocality(first)
  const normalizedSecond = normalizeLocality(second)
  return Boolean(normalizedFirst) && normalizedFirst === normalizedSecond
}

export function providerMatchesRepairLocation(provider, location = {}) {
  const addressComponents = extractAddressComponents(location)
  const providerAreas = new Set([
    ...normalizeServiceAreaValues(provider.serviceAreas),
    ...(provider.normalizedServiceAreas ?? []),
  ])

  const localityMatch = addressComponents.some(({ normalized }) =>
    providerAreas.has(normalized),
  )
  if (localityMatch) return true

  const normalizedCity = normalizeLocality(location.city)
  if (
    provider.cityWideCoverage &&
    normalizedCity &&
    (provider.normalizedCoverageCity || normalizeLocality(provider.coverageCity)) === normalizedCity
  ) {
    return true
  }

  const normalizedPinCode = normalizePinCode(location.postalCode)
  const providerPinCodes = new Set([
    ...normalizePinCodeValues(provider.coveredPinCodes),
    ...(provider.normalizedCoveredPinCodes ?? []),
  ])

  return Boolean(normalizedPinCode && providerPinCodes.has(normalizedPinCode))
}
