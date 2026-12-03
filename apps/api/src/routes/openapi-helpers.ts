import { z } from '@hono/zod-openapi'
import { ErrorBody } from '@wandr/contract'
import { HTTPException } from 'hono/http-exception'

export const error = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})

export const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})

export const orNotFound = <T>(value: T | null) => {
  if (!value) throw new HTTPException(404)
  return value
}
