import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { CreatedPhotoFind, FindChanges, NewFind, NewPhotoFind, Walk } from '@wandr/contract'
import { HTTPException } from 'hono/http-exception'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { createFind, createPhotoFind, deleteFind, updateFind } from '../db/finds.ts'
import { findWalk, ownsWalk } from '../db/walks.ts'
import { orNotFound } from '../http/errors.ts'
import { error, json } from '../http/responses.ts'
import { readUpload } from '../photos/pipeline.ts'
import { sweepPhotosQuietly } from '../photos/sweep.ts'
import { storeUploadedPhoto, uploadLimit } from '../photos/upload.ts'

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

const createPhotoFindRoute = createRoute({
  method: 'post',
  path: '/api/walks/{walkId}/finds/photo',
  summary: 'Add a find with a photo to a walk',
  security: [{ session: [] }],
  middleware: [requireSession, uploadLimit] as const,
  request: {
    ...walkParams,
    body: { content: { 'multipart/form-data': { schema: NewPhotoFind } }, required: true },
  },
  responses: {
    201: json(CreatedPhotoFind, 'The walk and the ID of its new find'),
    400: error('Invalid fields or photo'),
    401: error('No valid session'),
    404: error('No such walk among yours'),
    429: error('Too many photos are being processed; try again shortly'),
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
  .openapi(createPhotoFindRoute, async (c) => {
    const { walkId } = c.req.valid('param')
    const { userId } = c.var
    const { photo, ...find } = c.req.valid('form')
    if (!(await ownsWalk(userId, walkId))) throw new HTTPException(404)
    const bytes = await readUpload(photo)
    const findId = await storeUploadedPhoto(bytes, (photoId) =>
      createPhotoFind(userId, walkId, { ...find, photoId }),
    )
    const walk = orNotFound(await findWalk(userId, walkId))
    return c.json({ walk, findId }, 201)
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
