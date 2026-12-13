import { Router } from 'express'
import { getProfile, updateProfile } from '../controllers/providerController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate from '../middleware/validate.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'
import { updateProviderProfileSchema } from '../utils/providerProfileSchemas.js'

const router = Router()

router.use(authenticate, authorizeRoles('provider'))
router.use(requireCsrf)
router.get('/profile', getProfile)
router.patch(
  '/profile',
  validate(updateProviderProfileSchema),
  sharedRateLimit({ name: 'provider-profile-update', limit: 30, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  updateProfile,
)

export default router
