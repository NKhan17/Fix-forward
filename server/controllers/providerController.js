import {
  getProviderProfile,
  updateProviderProfile,
} from '../services/providerProfileService.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getProfile = asyncHandler(async (request, response) => {
  const provider = await getProviderProfile(request.user._id)
  response.json({ provider })
})

export const updateProfile = asyncHandler(async (request, response) => {
  await updateProviderProfile(request.user._id, request.validatedBody)
  const provider = await getProviderProfile(request.user._id)
  response.json({ provider })
})
