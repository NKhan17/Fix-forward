import { uploadProviderLogo, uploadRepairImage } from '../config/cloudinary.js'
import Provider from '../models/Provider.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'

export const uploadImage = asyncHandler(async (request, response) => {
  const image = await uploadRepairImage(request.file.buffer)
  response.status(201).json({ image })
})

export const uploadLogo = asyncHandler(async (request, response) => {
  const image = await uploadProviderLogo(request.file.buffer)
  const provider = await Provider.findOneAndUpdate(
    { owner: request.user._id },
    { $set: { profileImage: image.url } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!provider) {
    throw new AppError('Provider profile not found', 403, 'PROVIDER_PROFILE_REQUIRED')
  }
  response.status(201).json({ image })
})
