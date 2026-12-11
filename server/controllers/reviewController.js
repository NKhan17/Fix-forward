import { createRepairReview } from '../services/reviewService.js'
import asyncHandler from '../utils/asyncHandler.js'

export const create = asyncHandler(async (request, response) => {
  const review = await createRepairReview(
    request.user._id,
    request.validatedParams.repairRequestId,
    request.validatedBody,
  )
  response.status(201).json({ review })
})
