import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  extractAddressComponents,
  normalizeLocality,
  providerMatchesRepairLocation,
} from '../utils/localityMatching.js'

describe('normalized locality matching', () => {
  it('normalizes case, spacing, punctuation, and approved aliases', () => {
    assert.equal(normalizeLocality('ANANDNAGAR'), 'anandnagar')
    assert.equal(normalizeLocality('Anand   Nagar'), 'anandnagar')
    assert.equal(normalizeLocality('Anand-Nagar'), 'anandnagar')
    assert.equal(normalizeLocality('Hebbal.'), 'hebbal')
  })

  it('extracts each structured address component without changing the source', () => {
    const location = {
      houseBuilding: '1st Main Road',
      streetArea: 'Anandnagar, Hebbal',
      city: 'Bengaluru',
      region: 'Karnataka',
      postalCode: '560024',
    }
    assert.deepEqual(
      extractAddressComponents(location).map((component) => component.normalized),
      ['1stmainroad', 'anandnagar', 'hebbal', 'karnataka'],
    )
    assert.equal(location.streetArea, 'Anandnagar, Hebbal')
  })

  it('matches exact components in later positions but rejects unrelated and unapproved names', () => {
    const location = {
      houseBuilding: '1st Main Road',
      streetArea: 'Anandnagar, Hebbal',
      city: 'Bengaluru',
      region: 'Karnataka',
    }
    assert.equal(
      providerMatchesRepairLocation({ serviceAreas: ['Hebbal'] }, location),
      true,
    )
    assert.equal(
      providerMatchesRepairLocation({ serviceAreas: ['Anand Nagar'] }, location),
      true,
    )
    assert.equal(
      providerMatchesRepairLocation({ serviceAreas: ['Anandnagar East'] }, location),
      false,
    )
    assert.equal(
      providerMatchesRepairLocation({ serviceAreas: ['Whitefield'] }, location),
      false,
    )
  })

  it('does not qualify city-only service areas and handles explicit city/PIN coverage', () => {
    const location = {
      houseBuilding: '1st Main Road',
      streetArea: 'Anandnagar',
      city: 'Bengaluru',
      region: 'Karnataka',
      postalCode: '560024',
    }
    assert.equal(
      providerMatchesRepairLocation({ serviceAreas: ['Bengaluru'] }, location),
      false,
    )
    assert.equal(
      providerMatchesRepairLocation({
        serviceAreas: [],
        cityWideCoverage: true,
        coverageCity: 'Bengaluru',
      }, location),
      true,
    )
    assert.equal(
      providerMatchesRepairLocation({
        serviceAreas: [],
        coveredPinCodes: ['560024'],
      }, location),
      true,
    )
    assert.equal(
      providerMatchesRepairLocation({
        serviceAreas: [],
        coveredPinCodes: ['560025'],
      }, location),
      false,
    )
  })

  it('supports legacy display service areas without normalized comparison fields', () => {
    const legacyProvider = {
      serviceAreas: ['Anand Nagar, Hebbal'],
    }
    assert.equal(
      providerMatchesRepairLocation(legacyProvider, {
        streetArea: 'Hebbal',
        city: 'Bengaluru',
      }),
      true,
    )
  })
})
