import Provider from '../models/Provider.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { clearAuthCookie, setAuthCookie } from '../utils/authCookies.js'
import {
  createAuthSession,
  issueCsrfToken,
  revokeAuthSession,
} from '../services/authSessionService.js'
import { logSecurityEvent } from '../utils/securityLogger.js'
import { getProviderProfile } from '../services/providerProfileService.js'

export const register = asyncHandler(async (request, response) => {
  const {
    name,
    email,
    password,
    role,
    privacyAccepted,
    termsAccepted,
  } = request.validatedBody
  const existingUser = await User.exists({ email })

  if (existingUser) {
    logSecurityEvent('registration_rejected', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      reason: 'account_unavailable',
    })
    throw new AppError('Unable to create this account', 409, 'ACCOUNT_UNAVAILABLE')
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    privacyPolicyVersion: privacyAccepted ? '1.0' : '',
    privacyPolicyAcceptedAt: privacyAccepted ? new Date() : null,
    termsVersion: termsAccepted ? '1.0' : '',
    termsAcceptedAt: termsAccepted ? new Date() : null,
  })
  let provider

  if (role === 'provider') {
    const { businessName, description, serviceCategories, serviceAreas } = request.validatedBody

    try {
      provider = await Provider.create({
        owner: user._id,
        businessName,
        description,
        serviceCategories,
        serviceAreas,
      })
    } catch (error) {
      try {
        await User.deleteOne({ _id: user._id })
      } catch (rollbackError) {
        console.error('Could not roll back a provider account after profile creation failed', {
          name: rollbackError?.name || 'Error',
          code: rollbackError?.code,
        })
      }
      throw error
    }
  }

  const session = await createAuthSession(user._id)
  setAuthCookie(response, session.token, session.expiresAt.getTime() - Date.now())
  response.status(201).json({ user, provider })
})

export const login = asyncHandler(async (request, response) => {
  const { email, password } = request.validatedBody
  const user = await User.findOne({ email }).select('+password')

  if (!user || !(await user.comparePassword(password))) {
    logSecurityEvent('login_failed', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      reason: 'invalid_credentials',
    })
    throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS')
  }

  const session = await createAuthSession(user._id)
  setAuthCookie(response, session.token, session.expiresAt.getTime() - Date.now())
  response.json({ user })
})

export const getCurrentUser = asyncHandler(async (request, response) => {
  const provider =
    request.user.role === 'provider'
      ? await getProviderProfile(request.user._id)
      : null

  response.json({
    user: request.user,
    provider,
  })
})

export const csrf = asyncHandler(async (request, response) => {
  const csrfToken = await issueCsrfToken(request.sessionId)
  response.json({ csrfToken })
})

export const logout = asyncHandler(async (request, response) => {
  await revokeAuthSession(request.sessionId)
  clearAuthCookie(response)
  response.json({ success: true })
})
