import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { ErrorBody, Session } from '@wandr/contract'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'

// The account and session routes of the spec's D1.

const unauthorized = {
  description: 'No valid session',
  content: { 'application/json': { schema: ErrorBody } },
}

const sessionRoute = createRoute({
  method: 'get',
  path: '/api/auth/session',
  summary: 'Who is signed in',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  responses: {
    200: {
      description: 'The signed-in user',
      content: { 'application/json': { schema: Session } },
    },
    401: unauthorized,
  },
})

export const auth = new OpenAPIHono<SessionEnv>().openapi(sessionRoute, (c) =>
  c.json({ user: { email: c.var.user.email } }, 200),
)
