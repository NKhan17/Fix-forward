import {
  acceptQuotation,
  createQuotation,
  listCustomerQuotations,
} from '../services/quotationService.js'
import asyncHandler from '../utils/asyncHandler.js'

export const listForRepair = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const quotations = await listCustomerQuotations(request.user._id, repairRequestId)
  response.json({ quotations })
})

export const create = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const quotation = await createQuotation(
    request.user._id,
    repairRequestId,
    request.validatedBody,
  )
  response.status(201).json({ quotation })
})

export const accept = asyncHandler(async (request, response) => {
  const { repairRequestId, quotationId } = request.validatedParams
  const result = await acceptQuotation(request.user._id, repairRequestId, quotationId)
  response.json(result)
})
