import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import AppError from '../utils/AppError.js'

function hashKey(value) {
  return createHash('sha256').update(String(value)).digest('hex')
}

function getClientKey(request, keyFrom) {
  if (keyFrom === 'user') {
    return request.user?._id?.toString()
  }
  if (keyFrom === 'ip') {
    return request.ip
  }
  if (keyFrom === 'body-email') {
    return request.validatedBody?.email
  }
  return null
}

export default function sharedRateLimit({
  name,
  limit,
  windowMs,
  keyFrom = 'ip',
  keyFromBody,
}) {
  return async function rateLimit(request, _response, next) {
    const rawKey = keyFromBody
      ? request.validatedBody?.[keyFromBody]
      : getClientKey(request, keyFrom)

    if (!rawKey) {
      return next()
    }

    const key = `${name}:${hashKey(rawKey)}`
    const now = new Date()
    const expiresAt = new Date(now.getTime() + windowMs)

    try {
      const collection = mongoose.connection.db?.collection('security_rate_limits')
      if (!collection) {
        throw new AppError(
          'Request limit service is unavailable',
          503,
          'RATE_LIMIT_UNAVAILABLE',
        )
      }

      await collection.createIndex({ key: 1 }, { unique: true })
      await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })

      const existing = await collection.findOneAndUpdate(
        { key, expiresAt: { $gt: now } },
        { $inc: { count: 1 } },
        { returnDocument: 'after' },
      )

      let count = existing?.count
      if (!count) {
        const reset = await collection.updateOne(
          { key },
          {
            $set: {
              count: 1,
              expiresAt,
            },
          },
          { upsert: true },
        )
        count = reset.modifiedCount || reset.upsertedCount ? 1 : 1
      }

      if (count > limit) {
        return next(new AppError(
          'Too many requests. Please try again later.',
          429,
          'RATE_LIMITED',
        ))
      }

      next()
    } catch (error) {
      if (error?.code === 11000) {
        return rateLimit(request, _response, next)
      }
      next(error)
    }
  }
}
