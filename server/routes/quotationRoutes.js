import { Router } from 'express'
import { accept, create, listForRepair } from '../controllers/quotationController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { createQuotationSchema, quotationParamsSchema } from '../utils/quotationSchemas.js'
import { repairParamsSchema } from '../utils/repairSchemas.js'

const router = Router({ mergeParams: true })

router.use(authenticate)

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
  create,
)
router.post(
  '/:quotationId/accept',
  authorizeRoles('customer'),
  validateParams(quotationParamsSchema),
  accept,
)

export default router
