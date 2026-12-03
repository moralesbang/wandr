import { z } from '@hono/zod-openapi'
import { ErrorBody } from '@wandr/contract'

export const error = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})

export const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})
