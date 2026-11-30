import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { readSessionCookie, setSessionCookie } from './cookie.ts'
import { validateSession } from './session.ts'

export type SessionEnv = {
  Variables: {
    /** The only way a journal route learns who is asking (API-003). */
    userId: string
    user: { id: string; email: string }
  }
}

// Every route behind a session: 401 through the error handler without one
// (API-011), and the cookie sent again whenever the session was extended.
export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  const token = readSessionCookie(c)
  const session = token ? await validateSession(token) : null
  if (!session) throw new HTTPException(401)

  if (session.extended) setSessionCookie(c, token!)
  c.set('userId', session.user.id)
  c.set('user', session.user)
  await next()
})
