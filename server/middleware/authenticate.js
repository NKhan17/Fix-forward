import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'

const authenticate = asyncHandler(async (request, _response, next) => {
  const authorization = request.get('authorization')
  const [scheme, token] = authorization?.split(' ') ?? []

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication is required', 401, 'UNAUTHENTICATED')
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError('The authentication token is invalid or expired', 401, 'INVALID_TOKEN')
    }
    throw error
  }

  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    throw new AppError('The authentication token is invalid', 401, 'INVALID_TOKEN')
  }

  const user = await User.findById(payload.sub).select('_id name email role')
  if (!user) {
    throw new AppError('The account for this token no longer exists', 401, 'INVALID_TOKEN')
  }

  request.user = user
  next()
})

export default authenticate
