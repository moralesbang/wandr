import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { NewFind, Walk } from '@wandr/contract'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { createFind } from '../db/finds.ts'
import { error, json, orNotFound } from './openapi-helpers.ts'

const walkParams = { params: z.object({ walkId: z.string() }) }

const createFindRoute = createRoute({
  method: 'post',
  path: '/api/walks/{walkId}/finds',
  summary: 'Add a find to a walk',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    ...walkParams,
    body: { content: { 'application/json': { schema: NewFind } }, required: true },
  },
  responses: {
    201: json(Walk, 'The walk with its new find'),
    400: error('Invalid fields'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

export const findsRoutes = new OpenAPIHono<SessionEnv>().openapi(createFindRoute, async (c) => {
  const { walkId } = c.req.valid('param')
  return c.json(orNotFound(await createFind(c.var.userId, walkId, c.req.valid('json'))), 201)
})
