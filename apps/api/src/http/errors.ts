import type { Hook } from '@hono/zod-openapi'
import type { ErrorBody, ErrorCode } from '@wandr/contract'
import type { Env, ErrorHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'

const errorBody = (code: ErrorCode, message: string, issues?: ErrorBody['error']['issues']) => ({
  error: { code, message, ...(issues && { issues }) },
})

type Issues = NonNullable<ErrorBody['error']['issues']>

// A 400 a handler decides on, such as an email already in use. Thrown like any
// other error, so the body still comes from one place (API-011).
export class InvalidFields extends HTTPException {
  constructor(readonly issues: Issues) {
    super(400)
  }
}

// Too many failed sign-ins for one email (spec D6); Retry-After says when to try again.
export class TooManyRequests extends HTTPException {
  constructor(readonly retryAfterSeconds: number) {
    super(429)
  }
}

const CODES: Partial<Record<number, ErrorCode>> = {
  400: 'bad_request',
  401: 'unauthorized',
  404: 'not_found',
  429: 'too_many_requests',
}

const MESSAGES: Record<ErrorCode, string> = {
  bad_request: 'Some fields need another look.',
  unauthorized: 'Sign in to continue.',
  not_found: 'Not found.',
  too_many_requests: 'Too many attempts. Try again in a few minutes.',
  internal: 'Something went wrong.',
}

// Request validation fails here, with every issue, before a handler runs (API-011).
export const validationHook: Hook<unknown, Env, string, unknown> = (result, c) => {
  if (result.success) return
  const issues = result.error.issues.map((issue) => ({
    path: issue.path.filter((key) => typeof key !== 'symbol'),
    message: issue.message,
  }))
  return c.json(errorBody('bad_request', MESSAGES.bad_request, issues), 400)
}

// Missing, not yours, revoked or unknown: the same body every time (API-004).
export const notFound: NotFoundHandler = (c) =>
  c.json(errorBody('not_found', MESSAGES.not_found), 404)

export const onError: ErrorHandler = (err, c) => {
  if (err instanceof InvalidFields) {
    return c.json(errorBody('bad_request', MESSAGES.bad_request, err.issues), 400)
  }
  if (err instanceof TooManyRequests) {
    c.header('Retry-After', String(err.retryAfterSeconds))
  }
  if (err instanceof HTTPException) {
    const code = CODES[err.status]
    return code ? c.json(errorBody(code, MESSAGES[code]), err.status) : err.getResponse()
  }
  // The stack without its message: a driver's message can quote the values it was given.
  const frames = err.stack?.split('\n').slice(1).join('\n') ?? ''
  console.error(`${err.name}\n${frames}`)
  return c.json(errorBody('internal', MESSAGES.internal), 500)
}
