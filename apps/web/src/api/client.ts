import { notFound } from '@tanstack/react-router'
import { ErrorBody } from '@wandr/contract'
import createClient from 'openapi-fetch'
import type { paths } from './schema.gen'

// Same origin as the SPA: Hono serves both (docs/05-architecture.md §2).
export const api = createClient<paths>({ baseUrl: '' })

export class ApiError extends Error {
  readonly status: number
  // What the API said, when it said anything: the forms show its `message` and `issues`.
  readonly body?: ErrorBody

  constructor(status: number, body?: ErrorBody) {
    super(`The API answered ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type ApiResult<Data> = { data?: Data; error?: unknown; response: Response }

// The only place a response becomes data or an error (data-layer DL-011): a 404
// is the route's "not found", anything else that isn't ok is an ApiError.
export const unwrap = async <Data>(request: Promise<ApiResult<Data>>): Promise<Data> => {
  const { data, error, response } = await request
  if (response.status === 404) throw notFound()
  // A 204 has no body by design; any other answer without data is a failure.
  if (!response.ok || (data === undefined && response.status !== 204)) {
    const body = ErrorBody.safeParse(error)
    throw new ApiError(response.status, body.success ? body.data : undefined)
  }
  return data as Data
}
