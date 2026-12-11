import { Router } from 'express'
import { create } from '../controllers/reviewController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { repairParamsSchema } from '../utils/repairSchemas.js'
import { createReviewSchema } from '../utils/reviewSchemas.js'

const router = Router({ mergeParams: true })

router.use(authenticate, authorizeRoles('customer'))
router.post('/', validateParams(repairParamsSchema), validate(createReviewSchema), create)

export default router
