import {
  decideProviderVerification,
  getPlatformOverview,
  listPendingProviders,
} from '../services/adminService.js'
import asyncHandler from '../utils/asyncHandler.js'
import { logSecurityEvent } from '../utils/securityLogger.js'

export const overview = asyncHandler(async (_request, response) => {
  const statistics = await getPlatformOverview()
  response.json({ statistics })
})

export const pendingProviders = asyncHandler(async (_request, response) => {
  const providers = await listPendingProviders()
  response.json({ providers })
})

export const reviewProvider = asyncHandler(async (request, response) => {
  const provider = await decideProviderVerification(
    request.validatedParams.providerId,
    request.user._id,
    request.validatedBody.decision,
    request.validatedBody.reason,
  )
  logSecurityEvent('provider_verification_changed', {
    requestId: request.requestId,
    method: request.method,
    path: request.path,
    role: request.user.role,
    reason: request.validatedBody.decision,
  })
  response.json({ provider })
})
