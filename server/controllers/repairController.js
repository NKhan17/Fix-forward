import {
  cancelRepairRequest,
  createRepairRequest,
  getCustomerRepairRequest,
  listCustomerRequests,
  listRelevantOpenRequests,
  updateRepairRequest,
} from '../services/repairRequestService.js'
import {
  confirmRepairCollection,
  getRepairHistory,
  listAssignedRepairs,
  listProviderQuotations,
  updateRepairProgress,
} from '../services/repairLifecycleService.js'
import asyncHandler from '../utils/asyncHandler.js'

export const create = asyncHandler(async (request, response) => {
  const repair = await createRepairRequest(request.user._id, request.validatedBody)
  response.status(201).json({ repair })
})

export const listMine = asyncHandler(async (request, response) => {
  const repairs = await listCustomerRequests(request.user._id)
  response.json({ repairs })
})

export const listOpen = asyncHandler(async (request, response) => {
  const repairs = await listRelevantOpenRequests(request.user._id)
  response.json({ repairs })
})

export const listAssigned = asyncHandler(async (request, response) => {
  const repairs = await listAssignedRepairs(request.user._id)
  response.json({ repairs })
})

export const listQuotations = asyncHandler(async (request, response) => {
  const quotations = await listProviderQuotations(request.user._id)
  response.json({ quotations })
})

export const getOne = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const result = await getCustomerRepairRequest(request.user._id, repairRequestId)
  response.json(result)
})

export const update = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const repair = await updateRepairRequest(
    request.user._id,
    repairRequestId,
    request.validatedBody,
  )
  response.json({ repair })
})

export const cancel = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const repair = await cancelRepairRequest(
    request.user._id,
    repairRequestId,
    request.validatedBody.reason,
  )
  response.json({ repair })
})

export const updateStatus = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const { status, note } = request.validatedBody
  const result = await updateRepairProgress(request.user._id, repairRequestId, status, note)
  response.json(result)
})

export const confirmCollection = asyncHandler(async (request, response) => {
  const { repairRequestId } = request.validatedParams
  const result = await confirmRepairCollection(
    request.user._id,
    repairRequestId,
    request.validatedBody.note,
  )
  response.json(result)
})

export const history = asyncHandler(async (request, response) => {
  const repairs = await getRepairHistory(request.user._id, request.user.role)
  response.json({ repairs })
})
