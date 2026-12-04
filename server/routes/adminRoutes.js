import { Router } from 'express'
import { overview, pendingProviders, reviewProvider } from '../controllers/adminController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { providerDecisionSchema, providerParamsSchema } from '../utils/adminSchemas.js'

const router = Router()

router.use(authenticate, authorizeRoles('admin'))
router.get('/overview', overview)
router.get('/providers/pending', pendingProviders)
router.patch(
  '/providers/:providerId/verification',
  validateParams(providerParamsSchema),
  validate(providerDecisionSchema),
  reviewProvider,
)

export default router
