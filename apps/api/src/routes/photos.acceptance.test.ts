import { describe, expect, test } from 'bun:test'
import { CreatedPhotoFind, PhotoMessage, Walk, type ErrorBody } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { finds, photoDeletions } from '../db/schema.ts'
import { bucket } from '../photos/bucket.ts'
import { photoKey } from '../photos/storage.ts'
import { bothKeys, keysOf, storePhoto } from '../test/photo-bucket.ts'
import {
  carriesGps,
  hugePng,
  phoneJpeg,
  plainGif,
  plainPng,
  upload,
} from '../test/photo-fixtures.ts'
import { insertFind, insertWalk } from '../test/journal-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const NOT_FOUND = { error: { code: 'not_found', message: 'Not found.' } }
const NOTE_OR_PHOTO = 'A find needs a note or a photo.'

const request = (cookie: string, method: string, path: string, body?: FormData) =>
  app.request(path, {
    method,
    headers: { 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    body,
  })

const photoPath = (walkId: string, findId: string) => `/api/walks/${walkId}/finds/${findId}/photo`

const putPhoto = (cookie: string, walkId: string, findId: string, form: FormData) =>
  request(cookie, 'PUT', photoPath(walkId, findId), form)

const setUp = async (find: Parameters<typeof insertFind>[1] = {}) => {
  const { userId, cookie } = await signInAs()
  const walk = await insertWalk(userId)
  return { userId, cookie, walk, find: await insertFind(walk.id, find) }
}

const photoOf = async (response: Response) => {
  expect(response.status).toBe(200)
  const walk = (await response.json()) as Walk
  return walk.finds[0]!.photoId!
}

const oversize = (extra: number) => {
  const bytes = new Uint8Array(10 * 1024 * 1024 + extra)
  bytes.set([0xff, 0xd8, 0xff])
  return bytes
}

const pendingDeletions = async () => (await db.select().from(photoDeletions)).map((r) => r.photoId)

const photoFindPath = (walkId: string) => `/api/walks/${walkId}/finds/photo`
const photoFind = async (bytes: Uint8Array, note?: string) => {
  const form = upload(bytes, 'photo.png', 'image/png')
  form.set('lat', '4.65')
  form.set('lng', '-74.08')
  if (note !== undefined) form.set('note', note)
  return form
}

describe('#43 AC3: a new find can be saved with a photo and no note', () => {
  test.each([
    [undefined, null],
    ['  Blue door  ', 'Blue door'],
  ])('saves the photo with note %s and serves it to its owner', async (note, expectedNote) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const response = await request(
      cookie,
      'POST',
      photoFindPath(walk.id),
      await photoFind(await plainPng(), note),
    )

    expect(response.status).toBe(201)
    const created = CreatedPhotoFind.parse(await response.json())
    expect(created.walk.finds).toEqual([
      {
        id: created.findId,
        lat: 4.65,
        lng: -74.08,
        note: expectedNote,
        photoId: expect.any(String),
      },
    ])
    const photoId = created.walk.finds[0]?.photoId
    expect(photoId).toBeTruthy()
    expect(await pendingDeletions()).toEqual([])
    const photo = await request(cookie, 'GET', `/api/photos/${photoId}?size=display`)
    expect(photo.status).toBe(200)
    expect(photo.headers.get('Content-Type')).toBe('image/webp')
  })

  test('a rejected image does not leave any find on the walk', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const response = await request(
      cookie,
      'POST',
      photoFindPath(walk.id),
      await photoFind(await plainGif(), 'Blue door'),
    )

    expect(response.status).toBe(400)
    const current = await request(cookie, 'GET', `/api/walks/${walk.id}`)
    expect(Walk.parse(await current.json()).finds).toEqual([])
    expect(await pendingDeletions()).toEqual([])
  })

  test('another account cannot add a photo-backed find', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const other = await signInAs()
    const response = await request(
      other.cookie,
      'POST',
      photoFindPath(walk.id),
      await photoFind(await plainPng()),
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
    const current = await request(cookie, 'GET', `/api/walks/${walk.id}`)
    expect(Walk.parse(await current.json()).finds).toEqual([])
  })
})

describe('#42 AC1: an upload is checked by its first bytes and its size', () => {
  test.each([
    ['a GIF', async () => upload(await plainGif(), 'walk.gif', 'image/gif')],
    ['text named .jpg', async () => upload(new TextEncoder().encode('not an image'), 'walk.jpg')],
    ['a file just over 10 MB', async () => upload(oversize(1))],
    ['a file far over 10 MB', async () => upload(oversize(1024 * 1024))],
    ['an image declaring 10000 x 10000 pixels', async () => upload(await hugePng(10_000))],
    [
      'no file',
      async () => {
        const form = new FormData()
        form.set('title', 'nope')
        return form
      },
    ],
    [
      'text in the photo field',
      async () => {
        const form = new FormData()
        form.set('photo', 'a string')
        return form
      },
    ],
  ])(
    '%s gets 400 at the photo field and the find keeps its note and photo',
    async (_case, make) => {
      const earlier = await storePhoto()
      const { cookie, walk, find } = await setUp({ photoId: earlier })
      const before = await db.select().from(finds).where(eq(finds.id, find.id))

      const response = await putPhoto(cookie, walk.id, find.id, await make())

      expect(response.status).toBe(400)
      const { error } = (await response.json()) as ErrorBody
      expect(error.code).toBe('bad_request')
      expect(error.issues?.map(({ path }) => path)).toEqual([['photo']])
      expect(await db.select().from(finds).where(eq(finds.id, find.id))).toEqual(before)
      expect(await pendingDeletions()).toEqual([])
      expect(await keysOf(earlier)).toEqual(bothKeys(earlier))
    },
  )

  test('the message names what is accepted', async () => {
    const { cookie, walk, find } = await setUp()

    const response = await putPhoto(cookie, walk.id, find.id, upload(new Uint8Array(8)))

    const { error } = (await response.json()) as ErrorBody
    expect(error.issues).toEqual([{ path: ['photo'], message: PhotoMessage }])
  })

  test.each([
    ['a JPEG', () => phoneJpeg(), 'photo.jpg'],
    ['a PNG', () => plainPng(), 'photo.png'],
    ['a PNG named .jpg', () => plainPng(), 'photo.jpg'],
  ])('%s is stored and the find points to it', async (_case, make, name) => {
    const { cookie, walk, find } = await setUp()

    const photoId = await photoOf(
      await putPhoto(cookie, walk.id, find.id, upload(await make(), name)),
    )

    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    const [row] = await db.select().from(finds).where(eq(finds.id, find.id))
    expect(row).toMatchObject({ photoId, note: find.note })
  })
})

describe('#42 AC2 and AC5: a stored photo has two sizes and no location', () => {
  test('a photo uploaded with GPS is read back from the bucket in both sizes without it', async () => {
    const original = await phoneJpeg()
    expect(carriesGps((await sharp(original).metadata()).exif)).toBe(true)
    const { cookie, walk, find } = await setUp()

    const photoId = await photoOf(await putPhoto(cookie, walk.id, find.id, upload(original)))

    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    for (const size of ['display', 'thumb'] as const) {
      const stored = Buffer.from(await bucket.file(photoKey(photoId, size)).arrayBuffer())
      const metadata = await sharp(stored).metadata()
      expect(metadata.format).toBe('webp')
      expect(carriesGps(metadata.exif)).toBe(false)
      expect([metadata.exif, metadata.xmp, metadata.iptc, metadata.icc]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ])
    }
  })

  test('a photo tagged with an orientation is stored upright', async () => {
    const { cookie, walk, find } = await setUp()

    const photoId = await photoOf(
      await putPhoto(cookie, walk.id, find.id, upload(await phoneJpeg())),
    )

    const stored = Buffer.from(await bucket.file(photoKey(photoId, 'display')).arrayBuffer())
    const { width, height } = await sharp(stored).metadata()
    expect([width, height]).toEqual([100, 200])
  })
})

describe('#42 AC3: replacing or removing a photo deletes its files', () => {
  test('a replacement deletes the earlier files and keeps the new ones', async () => {
    const earlier = await storePhoto()
    const { cookie, walk, find } = await setUp({ photoId: earlier })

    const photoId = await photoOf(
      await putPhoto(cookie, walk.id, find.id, upload(await plainPng())),
    )

    expect(photoId).not.toBe(earlier)
    expect(await keysOf(earlier)).toEqual([])
    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    expect(await pendingDeletions()).toEqual([])
  })

  test('removing deletes the files and clears photo_id, and the note stays', async () => {
    const photoId = await storePhoto()
    const { cookie, walk, find } = await setUp({ photoId })

    const response = await request(cookie, 'DELETE', photoPath(walk.id, find.id))

    expect(response.status).toBe(200)
    const body = (await response.json()) as Walk
    expect(body.finds[0]).toMatchObject({ id: find.id, note: find.note, photoId: null })
    expect(await keysOf(photoId)).toEqual([])
    expect(await pendingDeletions()).toEqual([])
  })

  test('removing the photo of a find with no note gets 400 and changes nothing', async () => {
    const photoId = await storePhoto()
    const { cookie, walk, find } = await setUp({ photoId, note: null })

    const response = await request(cookie, 'DELETE', photoPath(walk.id, find.id))

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.issues).toEqual([{ path: ['note'], message: NOTE_OR_PHOTO }])
    const [row] = await db.select().from(finds).where(eq(finds.id, find.id))
    expect(row?.photoId).toBe(photoId)
    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
  })

  test('removing the photo of a find that has none is a no-op', async () => {
    const { cookie, walk, find } = await setUp()

    const response = await request(cookie, 'DELETE', photoPath(walk.id, find.id))

    expect(response.status).toBe(200)
    expect(((await response.json()) as Walk).finds[0]).toMatchObject({ id: find.id, photoId: null })
  })

  test('deleting a find deletes its files', async () => {
    const photoId = await storePhoto()
    const { cookie, walk, find } = await setUp({ photoId })

    const response = await request(cookie, 'DELETE', `/api/walks/${walk.id}/finds/${find.id}`)

    expect(response.status).toBe(204)
    expect(await keysOf(photoId)).toEqual([])
    expect(await pendingDeletions()).toEqual([])
  })
})

const stored = async () => {
  const found = await setUp()
  const photoId = await photoOf(
    await putPhoto(found.cookie, found.walk.id, found.find.id, upload(await phoneJpeg())),
  )
  return { ...found, photoId }
}

describe('#42 AC4: a photo is served to its owner only', () => {
  test('the owner gets the WebP bytes with Cache-Control: private and no redirect', async () => {
    const { cookie, photoId } = await stored()

    const response = await request(cookie, 'GET', `/api/photos/${photoId}`)

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/webp')
    expect(response.headers.get('Cache-Control')).toBe('private')
    expect(response.headers.get('Location')).toBeNull()
    const served = Buffer.from(await response.arrayBuffer())
    const kept = Buffer.from(await bucket.file(photoKey(photoId, 'display')).arrayBuffer())
    expect(served.equals(kept)).toBe(true)
  })

  test('size=thumb serves the smaller version', async () => {
    const { cookie, photoId } = await stored()

    const response = await request(cookie, 'GET', `/api/photos/${photoId}?size=thumb`)

    const kept = Buffer.from(await bucket.file(photoKey(photoId, 'thumb')).arrayBuffer())
    expect(Buffer.from(await response.arrayBuffer()).equals(kept)).toBe(true)
  })

  test('a missing stored object gets 404 before a success response is sent', async () => {
    const { cookie, photoId } = await stored()
    await bucket.delete(photoKey(photoId, 'display'))

    const response = await request(cookie, 'GET', `/api/photos/${photoId}`)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
  })

  test('another account and an unknown id get the same 404', async () => {
    const { photoId } = await stored()
    const other = await signInAs()

    const theirs = await request(other.cookie, 'GET', `/api/photos/${photoId}`)
    const unknown = await request(other.cookie, 'GET', `/api/photos/${crypto.randomUUID()}`)

    expect(theirs.status).toBe(404)
    expect(await theirs.json()).toEqual(NOT_FOUND)
    expect(unknown.status).toBe(404)
    expect(await unknown.json()).toEqual(NOT_FOUND)
  })

  test('another account cannot replace or remove the photo', async () => {
    const { walk, find, photoId } = await stored()
    const other = await signInAs()

    const put = await putPhoto(other.cookie, walk.id, find.id, upload(await plainPng()))
    const remove = await request(other.cookie, 'DELETE', photoPath(walk.id, find.id))

    expect([put.status, remove.status]).toEqual([404, 404])
    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    expect(await pendingDeletions()).toEqual([])
  })
})
