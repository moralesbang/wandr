import type { MiddlewareHandler } from 'hono'

export const cacheControlFor = (path: string): string => {
  if (/^\/+(s|api\/+shared)(\/|$)/i.test(path)) return 'no-store'
  if (/^\/+api\/+photos(\/|$)/i.test(path)) return 'private'
  if (/^\/+api(\/|$)/i.test(path)) return 'no-store'
  if (path.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  return 'no-cache'
}

export const cacheControl = (): MiddlewareHandler => async (c, next) => {
  await next()
  c.header('Cache-Control', cacheControlFor(c.req.path))
}
