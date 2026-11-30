import type { Env, Hono } from 'hono'
import { serveStatic } from 'hono/bun'

// Why: architecture §2
export const mountSpa = <E extends Env>(app: Hono<E>, root: string) => {
  app.use('*', serveStatic({ root }))
  app.get('*', serveStatic({ root, path: 'index.html' }))
}
