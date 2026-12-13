import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import { loadConfig } from '../config/env.js'
import { createApp } from './app.js'

async function startServer() {
  const config = loadConfig()
  await connectDatabase(config.mongoUri)

  const app = createApp({ clientUrl: config.clientUrls })
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`FixForward API listening on port ${config.port}`)
  })

  let shuttingDown = false
  async function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`FixForward API received ${signal}; shutting down`)
    server.close(async (error) => {
      if (error) {
        console.error('HTTP server shutdown failed', { code: error?.code })
      }
      await mongoose.disconnect().catch((databaseError) => {
        console.error('Database shutdown failed', { code: databaseError?.code })
      })
      process.exitCode = error ? 1 : 0
    })
  }

  process.once('SIGTERM', () => shutdown('SIGTERM'))
  process.once('SIGINT', () => shutdown('SIGINT'))
}

startServer().catch((error) => {
  console.error('Failed to start FixForward API', {
    name: error?.name || 'Error',
    code: error?.code,
    message: error instanceof Error ? error.message : String(error),
  })
  process.exitCode = 1
})
