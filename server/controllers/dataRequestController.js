import DataRequest from '../models/DataRequest.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createDataRequest = asyncHandler(async (request, response) => {
  const dataRequest = await DataRequest.create({
    user: request.user._id,
    role: request.user.role,
    requestType: request.validatedBody.requestType,
    details: request.validatedBody.details,
  })
  response.status(201).json({
    dataRequest: {
      _id: dataRequest._id,
      requestType: dataRequest.requestType,
      status: dataRequest.status,
      createdAt: dataRequest.createdAt,
    },
  })
})

export const listDataRequests = asyncHandler(async (_request, response) => {
  const dataRequests = await DataRequest.find({ status: { $in: ['submitted', 'in_review'] } })
    .populate('user', 'name email role')
    .sort({ createdAt: 1 })
  response.json({ dataRequests })
})

export const updateDataRequest = asyncHandler(async (request, response) => {
  const dataRequest = await DataRequest.findByIdAndUpdate(
    request.validatedParams.dataRequestId,
    {
      $set: {
        status: request.validatedBody.status,
        adminNote: request.validatedBody.adminNote,
      },
    },
    { returnDocument: 'after', runValidators: true },
  )
  if (!dataRequest) {
    throw new AppError('Data request not found', 404, 'DATA_REQUEST_NOT_FOUND')
  }
  response.json({ dataRequest })
})
