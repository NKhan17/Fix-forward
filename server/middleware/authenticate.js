import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { logSecurityEvent } from '../utils/securityLogger.js'

const authenticate = asyncHandler(async (request, _response, next) => {
  const authorization = request.get('authorization')
  const [scheme, token] = authorization?.split(' ') ?? []

  if (scheme !== 'Bearer' || !token) {
    logSecurityEvent('authentication_failed', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      reason: 'missing_token',
    })
    throw new AppError('Authentication is required', 401, 'UNAUTHENTICATED')
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logSecurityEvent('authentication_failed', {
        requestId: request.requestId,
        method: request.method,
        path: request.path,
        reason: 'invalid_token',
      })
      throw new AppError('The authentication token is invalid or expired', 401, 'INVALID_TOKEN')
    }
    throw error
  }

  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    throw new AppError('The authentication token is invalid', 401, 'INVALID_TOKEN')
  }

  const user = await User.findById(payload.sub).select('_id name email role')
  if (!user) {
    logSecurityEvent('authentication_failed', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      reason: 'account_missing',
    })
    throw new AppError('The account for this token no longer exists', 401, 'INVALID_TOKEN')
  }

  request.user = user
  next()
})

export default authenticate
