import { uploadRepairImage } from '../config/cloudinary.js'
import asyncHandler from '../utils/asyncHandler.js'

export const uploadImage = asyncHandler(async (request, response) => {
  const image = await uploadRepairImage(request.file.buffer)
  response.status(201).json({ image })
})
