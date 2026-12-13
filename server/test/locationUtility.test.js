import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getLocationErrorMessage } from '../../client/src/utils/location.js'

describe('shared location error messages', () => {
  it('explains permission denial and timeout errors', () => {
    assert.match(getLocationErrorMessage({ code: 1 }), /permission was denied/)
    assert.match(getLocationErrorMessage({ code: 3 }), /timed out/)
  })

  it('explains secure-context and reverse-geocoding failures', () => {
    assert.match(getLocationErrorMessage({ code: 'secure-context' }), /HTTPS or localhost/)
    assert.match(
      getLocationErrorMessage({
        response: { data: { error: { message: 'Address lookup is unavailable' } } },
      }),
      /Address lookup is unavailable/,
    )
  })
})
