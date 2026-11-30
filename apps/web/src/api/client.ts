import { notFound } from '@tanstack/react-router'
import { ErrorBody } from '@wandr/contract'
import createClient from 'openapi-fetch'
import type { paths } from './schema.gen'

// Why: architecture §2
export const api = createClient<paths>({ baseUrl: '' })

export class ApiError extends Error {
  readonly status: number
  // Why: SPEC-auth-screens D2
  readonly body?: ErrorBody

  constructor(status: number, body?: ErrorBody) {
    super(`The API answered ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type ApiResult<Data> = { data?: Data; error?: unknown; response: Response }

// Why: DL-011
export const unwrap = async <Data>(request: Promise<ApiResult<Data>>): Promise<Data> => {
  const { data, error, response } = await request
  if (response.status === 404) throw notFound()
  if (!response.ok || (data === undefined && response.status !== 204)) {
    const body = ErrorBody.safeParse(error)
    throw new ApiError(response.status, body.success ? body.data : undefined)
  }
  return data as Data
}
