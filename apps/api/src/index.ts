import { app } from './app.ts'
import { env } from './env.ts'
import { recoverOrphanPhotosQuietly } from './photos/sweep.ts'

const SWEEP_INTERVAL_MS = 60 * 60 * 1000

const tls =
  env.TLS_CERT_FILE && env.TLS_KEY_FILE
    ? { cert: Bun.file(env.TLS_CERT_FILE), key: Bun.file(env.TLS_KEY_FILE) }
    : undefined

const server = Bun.serve({ port: env.PORT, fetch: app.fetch, tls })

console.log(`Wandr is listening on port ${server.port}`)

void recoverOrphanPhotosQuietly()
setInterval(() => void recoverOrphanPhotosQuietly(), SWEEP_INTERVAL_MS)

process.on('SIGTERM', async () => {
  await server.stop()
  process.exit(0)
})
