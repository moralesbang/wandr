import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { readSessionCookie, setSessionCookie } from './cookie.ts'
import { validateSession } from './session.ts'

export type SessionEnv = {
  Variables: {
    userId: string
    user: { id: string; email: string }
  }
}

export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  const token = readSessionCookie(c)
  const session = token ? await validateSession(token) : null
  if (!session) throw new HTTPException(401)

  if (session.extended) setSessionCookie(c, token!)
  c.set('userId', session.user.id)
  c.set('user', session.user)
  await next()
})
