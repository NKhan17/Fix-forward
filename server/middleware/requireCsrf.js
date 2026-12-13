import AppError from '../utils/AppError.js'
import { csrfTokenMatches } from '../services/authSessionService.js'

export default function requireCsrf(request, _response, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    next()
    return
  }

  if (process.env.NODE_ENV === 'test' && request.authViaBearer) {
    next()
    return
  }

  const token = request.get('x-csrf-token')
  if (!csrfTokenMatches(token, request.authSession)) {
    next(new AppError('A valid CSRF token is required', 403, 'INVALID_CSRF_TOKEN'))
    return
  }

  next()
}
