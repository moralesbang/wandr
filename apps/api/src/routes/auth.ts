import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { Credentials, ErrorBody, Session } from '@wandr/contract'
import { createAccount, verifyAccount } from '../auth/accounts.ts'
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../auth/cookie.ts'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { createSession, deleteSession } from '../auth/session.ts'
import { signInThrottle } from '../auth/sign-in-throttle.ts'
import { InvalidFields, TooManyRequests } from '../http/errors.ts'

// The account and session routes of the spec's D1.

const error = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})

const credentials = {
  body: { content: { 'application/json': { schema: Credentials } }, required: true },
}

const session = (description: string) => ({
  description,
  content: { 'application/json': { schema: Session } },
})

const signUpRoute = createRoute({
  method: 'post',
  path: '/api/auth/sign-up',
  summary: 'Create an account and sign in to it',
  request: credentials,
  responses: {
    201: session('The account was created; the session cookie is set'),
    400: error('Invalid fields, or the email already has an account'),
  },
})

const signInRoute = createRoute({
  method: 'post',
  path: '/api/auth/sign-in',
  summary: 'Sign in to an account',
  request: credentials,
  responses: {
    200: session('Signed in; the session cookie is set'),
    400: error("Invalid fields, or an email and password that don't match"),
    429: {
      ...error('Too many failed sign-ins for this email in the last 15 minutes'),
      headers: {
        'Retry-After': {
          description: 'Seconds until sign-in for this email is allowed again',
          schema: { type: 'integer' },
        },
      },
    },
  },
})

const signOutRoute = createRoute({
  method: 'post',
  path: '/api/auth/sign-out',
  summary: 'Sign out of the current session',
  responses: {
    204: { description: 'Signed out, or already signed out; the session cookie is cleared' },
  },
})

const sessionRoute = createRoute({
  method: 'get',
  path: '/api/auth/session',
  summary: 'Who is signed in',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  responses: {
    200: session('The signed-in user'),
    401: error('No valid session'),
  },
})

export const auth = new OpenAPIHono<SessionEnv>()
  .openapi(signUpRoute, async (c) => {
    const { email, password } = c.req.valid('json')
    const user = await createAccount(email, password)
    if (!user) {
      throw new InvalidFields([
        { path: ['email'], message: "There's already an account with this email." },
      ])
    }
    setSessionCookie(c, await createSession(user.id))
    return c.json({ user: { email: user.email } }, 201)
  })
  .openapi(signInRoute, async (c) => {
    const { email, password } = c.req.valid('json')
    const retryAfter = signInThrottle.retryAfter(email)
    if (retryAfter > 0) throw new TooManyRequests(retryAfter)

    const user = await verifyAccount(email, password)
    if (!user) {
      signInThrottle.recordFailure(email)
      // One body for an unknown email and a wrong password (spec D2).
      throw new InvalidFields([{ path: [], message: "That email and password don't match." }])
    }
    signInThrottle.clear(email)
    setSessionCookie(c, await createSession(user.id))
    return c.json({ user: { email: user.email } }, 200)
  })
  .openapi(signOutRoute, async (c) => {
    const token = readSessionCookie(c)
    if (token) await deleteSession(token)
    clearSessionCookie(c)
    return c.body(null, 204)
  })
  .openapi(sessionRoute, (c) => c.json({ user: { email: c.var.user.email } }, 200))
