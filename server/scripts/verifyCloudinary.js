import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import { createApp } from '../src/app.js'
import { loadConfig } from '../config/env.js'
import User from '../models/User.js'
import { createAuthToken } from '../utils/tokens.js'

const requiredCloudinaryVariables = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]
const assetFolder = 'fixforward/repair-requests/'
const imageBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

function getPublicIdFromSecureUrl(secureUrl) {
  const parsedUrl = new URL(secureUrl)
  const uploadPath = '/image/upload/'
  const uploadPathIndex = parsedUrl.pathname.indexOf(uploadPath)

  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname !== 'res.cloudinary.com' ||
    uploadPathIndex === -1
  ) {
    throw new Error('Cloudinary returned an unexpected asset URL')
  }

  let publicId = parsedUrl.pathname.slice(uploadPathIndex + uploadPath.length)
  publicId = publicId.replace(/^v\d+\//, '').replace(/\.[^/.]+$/, '')

  if (!publicId.startsWith(assetFolder)) {
    throw new Error('Uploaded asset is outside the repair image folder')
  }

  return publicId
}

async function verifyCloudinaryUpload() {
  let config
  let customer
  let server
  let uploadedPublicId
  let failed = false

  try {
    const missingVariables = requiredCloudinaryVariables.filter((name) => !process.env[name])
    if (missingVariables.length) {
      throw new Error(`Missing Cloudinary variables: ${missingVariables.join(', ')}`)
    }

    config = loadConfig(process.env)
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    })

    await mongoose.connect(config.mongoUri, {
      autoIndex: false,
      serverSelectionTimeoutMS: 10000,
    })

    const uniqueId = randomUUID()
    customer = await User.create({
      name: 'FixForward Phase 6 Integration Check',
      email: `fixforward-phase6-${uniqueId}@example.com`,
      password: randomUUID(),
      role: 'customer',
    })

    const app = createApp({ clientUrl: config.clientUrl })
    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })

    const form = new FormData()
    form.set('image', new Blob([imageBytes], { type: 'image/png' }), 'phase6-verification.png')
    const uploadResponse = await fetch(
      `http://127.0.0.1:${server.address().port}/api/uploads/images`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${createAuthToken(customer._id)}` },
        body: form,
        signal: AbortSignal.timeout(30000),
      },
    )

    if (!uploadResponse.ok) {
      throw new Error(`Authenticated upload endpoint returned HTTP ${uploadResponse.status}`)
    }

    const payload = await uploadResponse.json()
    uploadedPublicId = getPublicIdFromSecureUrl(payload.image?.url)

    const imageResponse = await fetch(payload.image.url, {
      signal: AbortSignal.timeout(15000),
    })
    if (!imageResponse.ok || !imageResponse.headers.get('content-type')?.startsWith('image/')) {
      throw new Error('Uploaded Cloudinary image could not be retrieved')
    }
    await imageResponse.arrayBuffer()

    console.log('Authenticated image upload and HTTPS retrieval succeeded.')
  } catch (error) {
    failed = true
    console.error(`Cloudinary verification failed (${error?.name || 'Error'}).`)
  } finally {
    if (uploadedPublicId) {
      try {
        const deletion = await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: 'image',
          type: 'upload',
          invalidate: true,
        })

        if (deletion.result !== 'ok') {
          failed = true
          console.error(`Cloudinary cleanup was not confirmed for ${uploadedPublicId}.`)
        } else {
          console.log('Only the identified temporary Cloudinary asset was deleted.')
        }
      } catch (error) {
        failed = true
        console.error(`Cloudinary cleanup failed for ${uploadedPublicId} (${error?.name || 'Error'}).`)
      }
    }

    if (customer) {
      try {
        const deletion = await User.deleteOne({
          _id: customer._id,
          email: customer.email,
          role: 'customer',
        })
        const remainingCustomer = await User.findOne({ _id: customer._id })

        if (deletion.deletedCount !== 1 || remainingCustomer) {
          failed = true
          console.error(`Temporary Atlas customer cleanup was not confirmed for ${customer._id}.`)
        } else {
          console.log('Only the temporary verification customer was deleted.')
        }
      } catch (error) {
        failed = true
        console.error(`Temporary Atlas customer cleanup failed (${error?.name || 'Error'}).`)
      }
    }

    if (server?.listening) {
      await new Promise((resolve) => server.close(resolve))
    }
    await mongoose.disconnect().catch(() => {
      failed = true
      console.error('Cloudinary verification database connection could not be closed cleanly.')
    })

    if (failed) {
      process.exitCode = 1
    }
  }
}

await verifyCloudinaryUpload()
