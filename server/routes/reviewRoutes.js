import { Router } from 'express'
import { create } from '../controllers/reviewController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { repairParamsSchema } from '../utils/repairSchemas.js'
import { createReviewSchema } from '../utils/reviewSchemas.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router({ mergeParams: true })

router.use(authenticate, authorizeRoles('customer'))
router.use(requireCsrf)
router.post(
  '/',
  validateParams(repairParamsSchema),
  validate(createReviewSchema),
  sharedRateLimit({ name: 'review-create', limit: 10, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  create,
)

export default router
