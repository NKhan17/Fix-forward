import { Router } from 'express'
import { accept, create, listForRepair } from '../controllers/quotationController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { createQuotationSchema, quotationParamsSchema } from '../utils/quotationSchemas.js'
import { repairParamsSchema } from '../utils/repairSchemas.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router({ mergeParams: true })

router.use(authenticate)
router.use(requireCsrf)

router.get(
  '/',
  authorizeRoles('customer'),
  validateParams(repairParamsSchema),
  listForRepair,
)
router.post(
  '/',
  authorizeRoles('provider'),
  validateParams(repairParamsSchema),
  validate(createQuotationSchema),
  sharedRateLimit({ name: 'quotation-create', limit: 30, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  create,
)
router.post(
  '/:quotationId/accept',
  authorizeRoles('customer'),
  validateParams(quotationParamsSchema),
  accept,
)

export default router
