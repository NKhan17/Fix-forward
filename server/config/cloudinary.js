import { v2 as cloudinary } from 'cloudinary'
import AppError from '../utils/AppError.js'

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      'Image uploads are unavailable until Cloudinary is configured',
      503,
      'CLOUDINARY_NOT_CONFIGURED',
    )
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  })

  return cloudinary
}

export function uploadRepairImage(buffer) {
  const client = configureCloudinary()

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: 'fixforward/repair-requests',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary image upload failed', { code: error.http_code })
          reject(new AppError('Image upload failed; please try again', 502, 'IMAGE_UPLOAD_FAILED'))
          return
        }

        if (!result?.secure_url?.startsWith('https://')) {
          reject(new AppError('Cloudinary did not return a secure image URL', 502, 'IMAGE_UPLOAD_FAILED'))
          return
        }

        resolve({
          url: result.secure_url,
          format: result.format,
          bytes: result.bytes,
        })
      },
    )

    uploadStream.end(buffer)
  })
}

export function uploadProviderLogo(buffer) {
  const client = configureCloudinary()

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder: 'fixforward/provider-profiles',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [
          { width: 512, height: 512, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary provider logo upload failed', { code: error.http_code })
          reject(new AppError('Provider logo upload failed; please try again', 502, 'IMAGE_UPLOAD_FAILED'))
          return
        }
        if (!result?.secure_url?.startsWith('https://')) {
          reject(new AppError('Cloudinary did not return a secure image URL', 502, 'IMAGE_UPLOAD_FAILED'))
          return
        }

        resolve({
          url: result.secure_url,
          format: result.format,
          bytes: result.bytes,
        })
      },
    )

    uploadStream.end(buffer)
  })
}
