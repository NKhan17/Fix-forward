import { Router } from 'express'
import { getCurrentUser, login, register } from '../controllers/authController.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import { loginSchema, registrationSchema } from '../utils/authSchemas.js'

const router = Router()

router.post(
  '/register',
  validate(registrationSchema),
  sharedRateLimit({ name: 'auth-register-ip', limit: 5, windowMs: 60 * 60 * 1000, keyFrom: 'ip' }),
  register,
)
router.post(
  '/login',
  validate(loginSchema),
  sharedRateLimit({ name: 'auth-login-ip', limit: 20, windowMs: 15 * 60 * 1000, keyFrom: 'ip' }),
  sharedRateLimit({ name: 'auth-login-email', limit: 5, windowMs: 15 * 60 * 1000, keyFromBody: 'email' }),
  login,
)
router.get('/me', authenticate, getCurrentUser)

export default router
