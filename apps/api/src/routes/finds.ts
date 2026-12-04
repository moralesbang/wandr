import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { FindChanges, NewFind, Walk } from '@wandr/contract'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { createFind, deleteFind, updateFind } from '../db/finds.ts'
import { orNotFound } from '../http/errors.ts'
import { error, json } from '../http/responses.ts'
import { sweepPhotosQuietly } from '../photos/sweep.ts'

const walkParams = { params: z.object({ walkId: z.string() }) }
const findParams = { params: z.object({ walkId: z.string(), findId: z.string() }) }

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

const updateFindRoute = createRoute({
  method: 'patch',
  path: '/api/walks/{walkId}/finds/{findId}',
  summary: "Edit a find's position or note",
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    ...findParams,
    body: { content: { 'application/json': { schema: FindChanges } }, required: true },
  },
  responses: {
    200: json(Walk, 'The walk with the find as it now is'),
    400: error('Invalid fields'),
    401: error('No valid session'),
    404: error('No such find on a walk of yours'),
  },
})

const deleteFindRoute = createRoute({
  method: 'delete',
  path: '/api/walks/{walkId}/finds/{findId}',
  summary: 'Delete a find; a link that selected it stays',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: findParams,
  responses: {
    204: { description: 'The find is gone, and from any link that selected it' },
    401: error('No valid session'),
    404: error('No such find on a walk of yours'),
  },
})

export const finds = new OpenAPIHono<SessionEnv>()
  .openapi(createFindRoute, async (c) => {
    const { walkId } = c.req.valid('param')
    return c.json(orNotFound(await createFind(c.var.userId, walkId, c.req.valid('json'))), 201)
  })
  .openapi(updateFindRoute, async (c) => {
    const { walkId, findId } = c.req.valid('param')
    const changes = c.req.valid('json')
    return c.json(orNotFound(await updateFind(c.var.userId, walkId, findId, changes)), 200)
  })
  .openapi(deleteFindRoute, async (c) => {
    const { walkId, findId } = c.req.valid('param')
    orNotFound(await deleteFind(c.var.userId, walkId, findId))
    await sweepPhotosQuietly()
    return c.body(null, 204)
  })
