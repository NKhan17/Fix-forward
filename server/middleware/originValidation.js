import AppError from '../utils/AppError.js'

export default function originValidation(allowedOrigins) {
  return function validateOrigin(request, _response, next) {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      next()
      return
    }

    const origin = request.get('origin')
    const referer = request.get('referer')
    let source = origin
    if (!source && referer) {
      try {
        source = new URL(referer).origin
      } catch {
        next(new AppError('The request origin is not allowed', 403, 'INVALID_ORIGIN'))
        return
      }
    }
    if (source && !allowedOrigins.has(source)) {
      next(new AppError('The request origin is not allowed', 403, 'INVALID_ORIGIN'))
      return
    }

    next()
  }
}
