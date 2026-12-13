import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { logSecurityEvent } from '../utils/securityLogger.js'
import { getAuthCookieName } from '../utils/authCookies.js'
import { findActiveAuthSession } from '../services/authSessionService.js'

const authenticate = asyncHandler(async (request, _response, next) => {
  let token = request.cookies?.[getAuthCookieName()]
  let authViaBearer = false
  if (!token && process.env.NODE_ENV === 'test') {
    const authorization = request.get('authorization')
    const [scheme, bearerToken] = authorization?.split(' ') ?? []
    if (scheme === 'Bearer' && bearerToken) token = bearerToken
    authViaBearer = Boolean(token)
  }

  if (!token) {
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

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    typeof payload.sid !== 'string'
  ) {
    throw new AppError('The authentication token is invalid', 401, 'INVALID_TOKEN')
  }

  const authSession = await findActiveAuthSession(payload.sid, payload.sub)
  if (!authSession) {
    logSecurityEvent('authentication_failed', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      reason: 'session_revoked_or_expired',
    })
    throw new AppError('The authentication session is no longer active', 401, 'INVALID_SESSION')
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
  request.authViaBearer = authViaBearer
  request.sessionId = payload.sid
  request.authSession = authSession
  next()
})

export default authenticate
