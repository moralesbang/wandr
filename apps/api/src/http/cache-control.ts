import type { MiddlewareHandler } from 'hono'

// Why: architecture §2
export const cacheControlFor = (path: string): string => {
  // Why: API-008
  if (/^\/+(s|api\/+shared)(\/|$)/i.test(path)) return 'no-store'
  if (/^\/+api(\/|$)/i.test(path)) return 'no-store'
  // Why: DEC-API-005
  if (path.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  // Why: DEC-API-005
  return 'no-cache'
}

export const cacheControl = (): MiddlewareHandler => async (c, next) => {
  await next()
  c.header('Cache-Control', cacheControlFor(c.req.path))
}
