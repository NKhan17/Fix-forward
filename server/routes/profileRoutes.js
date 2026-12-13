import { Router } from 'express'
import { getProfile, lookupAddress, updateProfile } from '../controllers/profileController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate from '../middleware/validate.js'
import sharedRateLimit from '../middleware/sharedRateLimit.js'
import requireCsrf from '../middleware/requireCsrf.js'
import { updateProfileSchema } from '../utils/profileSchemas.js'
import { reverseGeocodeSchema } from '../utils/reverseGeocodeSchemas.js'

const router = Router()

router.use(authenticate)
router.use(requireCsrf)
router.post(
  '/reverse-geocode',
  authorizeRoles('customer', 'provider'),
  validate(reverseGeocodeSchema),
  sharedRateLimit({ name: 'reverse-geocode-user', limit: 30, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  lookupAddress,
)
router.get('/', authorizeRoles('customer'), getProfile)
router.patch(
  '/',
  authorizeRoles('customer'),
  validate(updateProfileSchema),
  sharedRateLimit({ name: 'customer-profile-update', limit: 30, windowMs: 60 * 60 * 1000, keyFrom: 'user' }),
  updateProfile,
)

export default router
