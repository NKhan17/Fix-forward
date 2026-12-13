import cors from 'cors'
import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import mongoose from 'mongoose'
import adminRoutes from '../routes/adminRoutes.js'
import authRoutes from '../routes/authRoutes.js'
import dataRequestRoutes from '../routes/dataRequestRoutes.js'
import quotationRoutes from '../routes/quotationRoutes.js'
import providerRoutes from '../routes/providerRoutes.js'
import profileRoutes from '../routes/profileRoutes.js'
import repairRoutes from '../routes/repairRoutes.js'
import reviewRoutes from '../routes/reviewRoutes.js'
import uploadRoutes from '../routes/uploadRoutes.js'
import { errorHandler, notFoundHandler } from '../middleware/errorHandler.js'
import requestId from '../middleware/requestId.js'
import originValidation from '../middleware/originValidation.js'

function allowedOrigins(clientUrl) {
  const values = Array.isArray(clientUrl) ? clientUrl : [clientUrl]
  return new Set(
    values
      .flatMap((value) => String(value).split(','))
      .map((value) => value.trim())
      .filter(Boolean),
  )
}

export function createApp({ clientUrl = process.env.CLIENT_URL || 'http://localhost:5173' } = {}) {
  const app = express()
  const origins = allowedOrigins(clientUrl)

  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(requestId)
  app.use(helmet())
  app.use(cookieParser())
  app.use(originValidation(origins))
  app.use(cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || origins.has(origin)) {
        callback(null, true)
      } else {
        callback(null, false)
      }
    },
  }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_request, response) => {
    const databaseConnected = mongoose.connection.readyState === 1
    response.status(databaseConnected ? 200 : 503).json({
      status: databaseConnected ? 'ok' : 'unavailable',
      service: 'fixforward-api',
      database: databaseConnected ? 'connected' : 'disconnected',
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/data-requests', dataRequestRoutes)
  app.use('/api/providers', providerRoutes)
  app.use('/api/profile', profileRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api/uploads', uploadRoutes)
  app.use('/api/repairs/:repairRequestId/quotations', quotationRoutes)
  app.use('/api/repairs/:repairRequestId/reviews', reviewRoutes)
  app.use('/api/repairs', repairRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
