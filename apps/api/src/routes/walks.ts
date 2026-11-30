import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { ErrorBody, NewWalk, Walk, WalkChanges, WalkSummary } from '@wandr/contract'
import { HTTPException } from 'hono/http-exception'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { createWalk, deleteWalk, findWalk, listWalks, updateWalk } from '../db/walks.ts'

const error = (description: string) => ({
  description,
  content: { 'application/json': { schema: ErrorBody } },
})

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  description,
  content: { 'application/json': { schema } },
})

// Why: SPEC-walks-api D3
const walkParams = { params: z.object({ walkId: z.string() }) }

const listWalksRoute = createRoute({
  method: 'get',
  path: '/api/walks',
  summary: 'The journal: your walks, newest first',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  responses: {
    200: json(z.array(WalkSummary), 'Your walks'),
    401: error('No valid session'),
  },
})

const createWalkRoute = createRoute({
  method: 'post',
  path: '/api/walks',
  summary: 'Start a walk',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: { body: { content: { 'application/json': { schema: NewWalk } }, required: true } },
  responses: {
    201: json(Walk, 'The new walk'),
    400: error('Invalid fields'),
    401: error('No valid session'),
  },
})

const getWalkRoute = createRoute({
  method: 'get',
  path: '/api/walks/{walkId}',
  summary: 'A walk with its finds, route and link',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: walkParams,
  responses: {
    200: json(Walk, 'The walk'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

const updateWalkRoute = createRoute({
  method: 'patch',
  path: '/api/walks/{walkId}',
  summary: "Edit a walk's title or date",
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    ...walkParams,
    body: { content: { 'application/json': { schema: WalkChanges } }, required: true },
  },
  responses: {
    200: json(Walk, 'The walk as it now is'),
    400: error('Invalid fields'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

const deleteWalkRoute = createRoute({
  method: 'delete',
  path: '/api/walks/{walkId}',
  summary: 'Delete a walk with its finds, route and link',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: walkParams,
  responses: {
    204: { description: 'The walk is gone, and its link with it' },
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

const orNotFound = <T>(value: T | null) => {
  // Why: API-004
  if (!value) throw new HTTPException(404)
  return value
}

export const walks = new OpenAPIHono<SessionEnv>()
  .openapi(listWalksRoute, async (c) => c.json(await listWalks(c.var.userId), 200))
  .openapi(createWalkRoute, async (c) =>
    c.json(await createWalk(c.var.userId, c.req.valid('json')), 201),
  )
  .openapi(getWalkRoute, async (c) =>
    c.json(orNotFound(await findWalk(c.var.userId, c.req.valid('param').walkId)), 200),
  )
  .openapi(updateWalkRoute, async (c) => {
    const { walkId } = c.req.valid('param')
    return c.json(orNotFound(await updateWalk(c.var.userId, walkId, c.req.valid('json'))), 200)
  })
  .openapi(deleteWalkRoute, async (c) => {
    orNotFound(await deleteWalk(c.var.userId, c.req.valid('param').walkId))
    return c.body(null, 204)
  })
