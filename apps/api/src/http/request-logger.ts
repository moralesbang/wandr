import type { MiddlewareHandler } from 'hono'
import { redactPath } from './redact-path.ts'

export const requestLogger = (): MiddlewareHandler => async (c, next) => {
  const start = performance.now()
  await next()
  const ms = Math.round(performance.now() - start)
  console.log(`${c.req.method} ${redactPath(c.req.path)} ${c.res.status} ${ms}ms`)
}
