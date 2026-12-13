import { Router } from 'express'
import { createDataRequest } from '../controllers/dataRequestController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate from '../middleware/validate.js'
import { createDataRequestSchema } from '../utils/dataRequestSchemas.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router()

router.use(authenticate, authorizeRoles('customer', 'provider'))
router.use(requireCsrf)
router.post(
  '/',
  validate(createDataRequestSchema),
  sharedRateLimit({ name: 'data-request-create', limit: 5, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  createDataRequest,
)

export default router
