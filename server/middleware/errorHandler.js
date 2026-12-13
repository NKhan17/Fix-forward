import AppError from '../utils/AppError.js'
import { logSecurityEvent } from '../utils/securityLogger.js'

export function notFoundHandler(request, _response, next) {
  next(new AppError(`Route not found: ${request.method} ${request.path}`, 404, 'NOT_FOUND'))
}

export function errorHandler(error, request, response, _next) {
  let normalizedError = error

  if (error?.code === 11000) {
    const duplicateFields = Object.keys(error.keyPattern ?? {})
    if (duplicateFields.includes('repairRequest') && duplicateFields.includes('provider')) {
      normalizedError = new AppError(
        'An active quotation already exists for this provider and repair request',
        409,
        'ACTIVE_QUOTATION_EXISTS',
      )
    } else {
      normalizedError = new AppError('Unable to create this account', 409, 'ACCOUNT_UNAVAILABLE')
    }
  } else if (error?.code === 'LIMIT_FILE_SIZE') {
    normalizedError = new AppError('Image must be 5 MB or smaller', 413, 'IMAGE_TOO_LARGE')
  } else if (error?.name === 'MulterError') {
    normalizedError = new AppError('The image upload request is invalid', 400, 'INVALID_UPLOAD')
  } else if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    normalizedError = new AppError('The submitted data is invalid', 400, 'INVALID_DATA')
  } else if (error?.type === 'entity.parse.failed') {
    normalizedError = new AppError('Request body must contain valid JSON', 400, 'INVALID_JSON')
  }

  const statusCode = normalizedError.statusCode || 500
  const isExpectedError = normalizedError instanceof AppError

  if (!isExpectedError) {
    logSecurityEvent('unexpected_api_error', {
      requestId: request.requestId,
      method: request.method,
      path: request.path,
      code: error?.code,
      reason: error?.name || 'Error',
    })
  }

  const responseBody = {
    error: {
      code: normalizedError.code || 'INTERNAL_ERROR',
      message: isExpectedError ? normalizedError.message : 'An unexpected error occurred',
      requestId: request.requestId,
    },
  }

  if (normalizedError.details) {
    responseBody.error.details = normalizedError.details
  }

  response.status(statusCode).json(responseBody)
}
