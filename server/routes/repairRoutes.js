import { Router } from 'express'
import {
  cancel,
  confirmCollection,
  create,
  getOne,
  history,
  listAssigned,
  listMine,
  listOpen,
  listQuotations,
  update,
  updateStatus,
} from '../controllers/repairController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate, { validateParams } from '../middleware/validate.js'
import { cancelRepairSchema, createRepairSchema, repairParamsSchema, updateRepairSchema } from '../utils/repairSchemas.js'
import { collectionSchema, progressSchema } from '../utils/quotationSchemas.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router()

router.use(authenticate)
router.use(requireCsrf)

router.post(
  '/',
  authorizeRoles('customer'),
  validate(createRepairSchema),
  sharedRateLimit({ name: 'repair-create', limit: 20, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  create,
)
router.get('/', authorizeRoles('customer'), listMine)
router.get('/open', authorizeRoles('provider'), listOpen)
router.get('/assigned', authorizeRoles('provider'), listAssigned)
router.get('/my-quotations', authorizeRoles('provider'), listQuotations)
router.get('/history', authorizeRoles('customer', 'provider'), history)
router.get('/:repairRequestId', authorizeRoles('customer'), validateParams(repairParamsSchema), getOne)
router.patch(
  '/:repairRequestId',
  authorizeRoles('customer'),
  validateParams(repairParamsSchema),
  validate(updateRepairSchema),
  update,
)
router.post(
  '/:repairRequestId/cancel',
  authorizeRoles('customer'),
  validateParams(repairParamsSchema),
  validate(cancelRepairSchema),
  cancel,
)
router.patch(
  '/:repairRequestId/status',
  authorizeRoles('provider'),
  validateParams(repairParamsSchema),
  validate(progressSchema),
  updateStatus,
)
router.post(
  '/:repairRequestId/collection',
  authorizeRoles('customer'),
  validateParams(repairParamsSchema),
  validate(collectionSchema),
  confirmCollection,
)

export default router
