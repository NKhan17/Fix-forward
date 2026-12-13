import { Router } from 'express'
import { getProfile, updateProfile } from '../controllers/providerController.js'
import authenticate from '../middleware/authenticate.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import validate from '../middleware/validate.js'
import { updateProviderProfileSchema } from '../utils/providerProfileSchemas.js'

const router = Router()

router.use(authenticate, authorizeRoles('provider'))
router.get('/profile', getProfile)
router.patch('/profile', validate(updateProviderProfileSchema), updateProfile)

export default router
