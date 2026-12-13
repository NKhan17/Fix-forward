import AppError from '../utils/AppError.js'
import { logSecurityEvent } from '../utils/securityLogger.js'

export default function authorizeRoles(...allowedRoles) {
  return function authorizeRequest(request, _response, next) {
    if (!request.user) {
      return next(new AppError('Authentication is required', 401, 'UNAUTHENTICATED'))
    }

    if (!allowedRoles.includes(request.user.role)) {
      logSecurityEvent('authorization_denied', {
        requestId: request.requestId,
        method: request.method,
        path: request.path,
        role: request.user.role,
        reason: 'role_not_allowed',
      })
      return next(new AppError('You do not have permission to access this resource', 403, 'FORBIDDEN'))
    }

    next()
  }
}
