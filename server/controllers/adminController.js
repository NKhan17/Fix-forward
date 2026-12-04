import {
  decideProviderVerification,
  getPlatformOverview,
  listPendingProviders,
} from '../services/adminService.js'
import asyncHandler from '../utils/asyncHandler.js'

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
  response.json({ provider })
})
