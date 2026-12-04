import { fileTypeFromBuffer } from 'file-type'
import multer from 'multer'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const receiveRepairImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter(_request, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new AppError('Upload a JPEG, PNG, or WebP image', 400, 'INVALID_IMAGE_TYPE'))
      return
    }

    callback(null, true)
  },
}).single('image')

export const validateRepairImage = asyncHandler(async (request, _response, next) => {
  if (!request.file) {
    throw new AppError('Choose an image to upload', 400, 'IMAGE_REQUIRED')
  }

  const detectedType = await fileTypeFromBuffer(request.file.buffer)
  if (!detectedType || detectedType.mime !== request.file.mimetype) {
    throw new AppError('The uploaded file is not a valid supported image', 400, 'INVALID_IMAGE_CONTENT')
  }

  next()
})
