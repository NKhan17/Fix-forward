import { Router } from 'express'
import { getProfile, lookupAddress, updateProfile } from '../controllers/profileController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate from '../middleware/validate.js'
import { updateProfileSchema } from '../utils/profileSchemas.js'
import { reverseGeocodeSchema } from '../utils/reverseGeocodeSchemas.js'

const router = Router()

router.use(authenticate, authorizeRoles('customer'))
router.post('/reverse-geocode', validate(reverseGeocodeSchema), lookupAddress)
router.get('/', getProfile)
router.patch('/', validate(updateProfileSchema), updateProfile)

export default router
