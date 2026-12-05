import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { PhotoMaxBytes, PhotoMessage, PhotoSize, PhotoUpload, Walk } from '@wandr/contract'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import { requireSession, type SessionEnv } from '../auth/require-session.ts'
import { ownsPhoto, removePhoto } from '../db/photos.ts'
import { InvalidFields, orNotFound } from '../http/errors.ts'
import { error, json } from '../http/responses.ts'
import { readUpload } from '../photos/pipeline.ts'
import { replacePhoto } from '../photos/replace.ts'
import { readPhoto } from '../photos/storage.ts'
import { sweepPhotosQuietly } from '../photos/sweep.ts'

const MULTIPART_OVERHEAD = 64 * 1024

const uploadLimit = bodyLimit({
  maxSize: PhotoMaxBytes + MULTIPART_OVERHEAD,
  onError: () => {
    throw new InvalidFields([{ path: ['photo'], message: PhotoMessage }])
  },
})

const findParams = { params: z.object({ walkId: z.string(), findId: z.string() }) }

const putPhotoRoute = createRoute({
  method: 'put',
  path: '/api/walks/{walkId}/finds/{findId}/photo',
  summary: "Set a find's photo, replacing any earlier one",
  security: [{ session: [] }],
  middleware: [requireSession, uploadLimit] as const,
  request: {
    ...findParams,
    body: { content: { 'multipart/form-data': { schema: PhotoUpload } }, required: true },
  },
  responses: {
    200: json(Walk, 'The walk with the find as it now is'),
    400: error('No photo, or one that is not a JPEG, PNG or WebP of 10 MB or less'),
    401: error('No valid session'),
    404: error('No such find on a walk of yours'),
    429: error('Too many photos are being processed; try again shortly'),
  },
})

const deletePhotoRoute = createRoute({
  method: 'delete',
  path: '/api/walks/{walkId}/finds/{findId}/photo',
  summary: "Remove a find's photo",
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: findParams,
  responses: {
    200: json(Walk, 'The walk with the find as it now is'),
    400: error('The find has no note, so it would be left empty'),
    401: error('No valid session'),
    404: error('No such find on a walk of yours'),
  },
})

const getPhotoRoute = createRoute({
  method: 'get',
  path: '/api/photos/{photoId}',
  summary: "A find's photo, for its owner",
  security: [{ session: [] }],
  middleware: [requireSession] as const,
  request: {
    params: z.object({ photoId: z.string() }),
    query: z.object({ size: PhotoSize.default('display') }),
  },
  responses: {
    200: {
      description: 'The photo as WebP',
      content: { 'image/webp': { schema: z.string().meta({ format: 'binary' }) } },
    },
    401: error('No valid session'),
    404: error('No such photo among yours'),
  },
})

export const photos = new OpenAPIHono<SessionEnv>()
  .openapi(putPhotoRoute, async (c) => {
    const { walkId, findId } = c.req.valid('param')
    const { photo } = c.req.valid('form')
    const bytes = await readUpload(photo)
    const walk = orNotFound(await replacePhoto(c.var.userId, walkId, findId, bytes))
    await sweepPhotosQuietly()
    return c.json(walk, 200)
  })
  .openapi(deletePhotoRoute, async (c) => {
    const { walkId, findId } = c.req.valid('param')
    const walk = orNotFound(await removePhoto(c.var.userId, walkId, findId))
    await sweepPhotosQuietly()
    return c.json(walk, 200)
  })
  .openapi(getPhotoRoute, async (c) => {
    const { photoId } = c.req.valid('param')
    const { size } = c.req.valid('query')
    if (!(await ownsPhoto(c.var.userId, photoId))) throw new HTTPException(404)
    const bytes = await readPhoto(photoId, size)
    if (!bytes) throw new HTTPException(404)
    return c.body(bytes, 200, { 'Content-Type': 'image/webp' })
  })
