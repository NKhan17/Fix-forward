import { Router } from 'express'
import { uploadImage, uploadLogo } from '../controllers/uploadController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { receiveRepairImage, validateRepairImage } from '../middleware/repairImageUpload.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'

const router = Router()

router.use(authenticate)
router.use(requireCsrf)

router.post(
  '/images',
  authorizeRoles('customer'),
  receiveRepairImage,
  validateRepairImage,
  sharedRateLimit({ name: 'customer-upload', limit: 20, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  uploadImage,
)

router.post(
  '/provider-logo',
  authorizeRoles('provider'),
  receiveRepairImage,
  validateRepairImage,
  sharedRateLimit({ name: 'provider-logo-upload', limit: 20, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  uploadLogo,
)

export default router
