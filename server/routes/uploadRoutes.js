import { Router } from 'express'
import { uploadImage, uploadLogo } from '../controllers/uploadController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { receiveRepairImage, validateRepairImage } from '../middleware/repairImageUpload.js'

const router = Router()

router.post(
  '/images',
  authenticate,
  authorizeRoles('customer'),
  receiveRepairImage,
  validateRepairImage,
  uploadImage,
)

router.post(
  '/provider-logo',
  authenticate,
  authorizeRoles('provider'),
  receiveRepairImage,
  validateRepairImage,
  uploadLogo,
)

export default router
