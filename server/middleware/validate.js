import AppError from '../utils/AppError.js'

function validate(schema, source = 'body') {
  return function validateRequest(request, _response, next) {
    const result = schema.safeParse(request[source])

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))
      return next(
        new AppError('Request validation failed', 400, 'VALIDATION_ERROR', details),
      )
    }

    request[`validated${source[0].toUpperCase()}${source.slice(1)}`] = result.data
    next()
  }
}

export function validateParams(schema) {
  return validate(schema, 'params')
}

export default validate
