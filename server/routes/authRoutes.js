import { Router } from 'express'
import { getCurrentUser, login, register } from '../controllers/authController.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import { loginSchema, registrationSchema } from '../utils/authSchemas.js'

const router = Router()

router.post('/register', validate(registrationSchema), register)
router.post('/login', validate(loginSchema), login)
router.get('/me', authenticate, getCurrentUser)

export default router
