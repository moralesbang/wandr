import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { NotOnWalkMessage, PublicWalk, Selection, type Walk } from '@wandr/contract'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { findWalk } from '../db/walks.ts'
import { InvalidFields, orNotFound } from '../http/errors.ts'
import { error, json } from '../http/responses.ts'
import { projectWalk } from '../projection/project-walk.ts'

const sharePreviewRoute = createRoute({
  method: 'post',
  path: '/api/walks/{walkId}/share-preview',
  summary: 'What a selection of a walk would share, without saving it',
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    params: z.object({ walkId: z.string() }),
    body: { content: { 'application/json': { schema: Selection } }, required: true },
  },
  responses: {
    200: json(PublicWalk, 'The walk as the selection would share it'),
    400: error('Invalid selection'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
  },
})

const ownerPhotoAddress = (photoId: string) => `/api/photos/${photoId}?size=display`

const checkOnWalk = (walk: Walk, { findIds, stretch }: Selection) => {
  const finds = new Set(walk.finds.map(({ id }) => id))
  const points = new Set(walk.route.map(({ id }) => id))
  const issues = findIds.flatMap((id, index) =>
    finds.has(id) ? [] : [{ path: ['findIds', index], message: 'This find is not on this walk.' }],
  )
  for (const end of ['startId', 'endId'] as const) {
    if (stretch && !points.has(stretch[end])) {
      issues.push({ path: ['stretch', end], message: NotOnWalkMessage })
    }
  }
  if (issues.length > 0) throw new InvalidFields(issues)
}

export const links = new OpenAPIHono<SessionEnv>().openapi(sharePreviewRoute, async (c) => {
  const walk = orNotFound(await findWalk(c.var.userId, c.req.valid('param').walkId))
  const selection = c.req.valid('json')
  checkOnWalk(walk, selection)
  return c.json(projectWalk(walk, selection, ownerPhotoAddress), 200)
})
