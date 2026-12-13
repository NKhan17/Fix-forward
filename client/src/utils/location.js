import { getErrorMessage } from './errors.js'

export function getLocationErrorMessage(error) {
  if (error?.code === 1) {
    return 'Location permission was denied. Allow access in your browser settings or enter the address manually.'
  }
  if (error?.code === 2) {
    return 'Your current location could not be determined. Try again or enter the address manually.'
  }
  if (error?.code === 3) {
    return 'Finding your location timed out. Try again or enter the address manually.'
  }
  if (error?.code === 'secure-context') {
    return 'Current location requires HTTPS or localhost. You can enter the address manually.'
  }
  if (error?.code === 'unsupported') {
    return 'This browser does not support location access. You can enter the address manually.'
  }
  return `We could not look up an address for that location. ${getErrorMessage(error)} You can enter it manually.`
}

export async function getCurrentAddress(lookupAddress) {
  if (!window.isSecureContext) {
    const error = new Error('Location requires a secure context')
    error.code = 'secure-context'
    throw error
  }
  if (!navigator.geolocation) {
    const error = new Error('Geolocation is unsupported')
    error.code = 'unsupported'
    throw error
  }

  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      maximumAge: 0,
      timeout: 12000,
    })
  })

  return lookupAddress({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  })
}
