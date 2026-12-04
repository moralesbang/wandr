import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { NewRoute, Walk } from '@wandr/contract'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { saveRoute } from '../db/route.ts'
import { orNotFound } from '../http/errors.ts'
import { error, json } from '../http/responses.ts'

const saveRouteRoute = createRoute({
  method: 'put',
  path: '/api/walks/{walkId}/route',
  summary: "Replace a walk's route with the points in the order sent",
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    params: z.object({ walkId: z.string() }),
    body: { content: { 'application/json': { schema: NewRoute } }, required: true },
  },
  responses: {
    200: json(Walk, 'The walk with its route as it now is'),
    400: error('Invalid points, or a point that is not on this walk'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

export const route = new OpenAPIHono<SessionEnv>().openapi(saveRouteRoute, async (c) => {
  const { walkId } = c.req.valid('param')
  return c.json(orNotFound(await saveRoute(c.var.userId, walkId, c.req.valid('json'))), 200)
})
