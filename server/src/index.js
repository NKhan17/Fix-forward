import { connectDatabase } from '../config/db.js'
import { loadConfig } from '../config/env.js'
import { createApp } from './app.js'

async function startServer() {
  const config = loadConfig()
  await connectDatabase(config.mongoUri)

  const app = createApp({ clientUrl: config.clientUrl })
  app.listen(config.port, () => {
    console.log(`FixForward API listening on http://localhost:${config.port}`)
  })
}

startServer().catch((error) => {
  console.error(`Failed to start FixForward API: ${error.message}`)
  process.exitCode = 1
})
