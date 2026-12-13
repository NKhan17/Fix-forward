import { Router } from 'express'
import { overview, pendingProviders, reviewProvider } from '../controllers/adminController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { providerDecisionSchema, providerParamsSchema } from '../utils/adminSchemas.js'
import { listDataRequests, updateDataRequest } from '../controllers/dataRequestController.js'
import { dataRequestParamsSchema, updateDataRequestSchema } from '../utils/dataRequestSchemas.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router()

router.use(authenticate, authorizeRoles('admin'))
router.use(requireCsrf)
router.get('/overview', overview)
router.get('/providers/pending', pendingProviders)
router.get('/data-requests', listDataRequests)
router.patch(
  '/data-requests/:dataRequestId',
  validateParams(dataRequestParamsSchema),
  validate(updateDataRequestSchema),
  updateDataRequest,
)
router.patch(
  '/providers/:providerId/verification',
  validateParams(providerParamsSchema),
  validate(providerDecisionSchema),
  sharedRateLimit({ name: 'admin-provider-review', limit: 30, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  reviewProvider,
)

export default router
