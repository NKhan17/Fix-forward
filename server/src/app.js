import cors from 'cors'
import express from 'express'
import adminRoutes from '../routes/adminRoutes.js'
import authRoutes from '../routes/authRoutes.js'
import quotationRoutes from '../routes/quotationRoutes.js'
import repairRoutes from '../routes/repairRoutes.js'
import uploadRoutes from '../routes/uploadRoutes.js'
import { errorHandler, notFoundHandler } from '../middleware/errorHandler.js'

export function createApp({ clientUrl = process.env.CLIENT_URL || 'http://localhost:5173' } = {}) {
  const app = express()

  app.disable('x-powered-by')
  app.use(cors({ origin: clientUrl }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_request, response) => {
    response.json({
      status: 'ok',
      service: 'fixforward-api',
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/uploads', uploadRoutes)
  app.use('/api/repairs/:repairRequestId/quotations', quotationRoutes)
  app.use('/api/repairs', repairRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
