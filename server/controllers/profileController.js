import User from '../models/User.js'
import { reverseGeocode } from '../services/reverseGeocodeService.js'
import asyncHandler from '../utils/asyncHandler.js'

function profileFields(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    savedAddress: user.savedAddress ?? null,
  }
}

export const getProfile = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user._id).select('name email role savedAddress')
  response.json({ user: profileFields(user) })
})

export const updateProfile = asyncHandler(async (request, response) => {
  const user = await User.findByIdAndUpdate(
    request.user._id,
    { $set: request.validatedBody },
    { returnDocument: 'after', runValidators: true, projection: 'name email role savedAddress' },
  )
  response.json({ user: profileFields(user) })
})

export const lookupAddress = asyncHandler(async (request, response) => {
  const { latitude, longitude } = request.validatedBody
  const address = await reverseGeocode(latitude, longitude)
  response.json({
    address,
    attribution: {
      label: '© OpenStreetMap contributors',
      url: 'https://www.openstreetmap.org/copyright',
    },
  })
})
