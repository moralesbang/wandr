import { describe, expect, test } from 'bun:test'
import { eq, sql } from 'drizzle-orm'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { reservePhoto, takeDeletion, swapPhoto } from '../db/photos.ts'
import { deleteWalk } from '../db/walks.ts'
import { finds, photoDeletions } from '../db/schema.ts'
import { insertFind, insertWalk } from '../test/journal-fixtures.ts'
import { bothKeys, bucketWithoutBucket, keysOf, storePhoto } from '../test/photo-bucket.ts'
import { signInAs } from '../test/sign-in-as.ts'
import { bucket } from './bucket.ts'
import { photoKey, writePhoto } from './storage.ts'
import { recoverOrphanPhotos, sweepPhotos } from './sweep.ts'
import { processPhoto } from './pipeline.ts'
import { plainPng } from '../test/photo-fixtures.ts'

const expire = (photoId: string) =>
  db
    .insert(photoDeletions)
    .values({ photoId, claimableUntil: sql`now() - interval '1 minute'` })
    .onConflictDoUpdate({
      target: photoDeletions.photoId,
      set: { claimableUntil: sql`now() - interval '1 minute'` },
    })

const claim = (photoId: string) =>
  db.insert(photoDeletions).values({ photoId, claimableUntil: sql`now() + interval '15 minutes'` })

const release = (photoId: string) => db.insert(photoDeletions).values({ photoId })

const pending = async () => (await db.select().from(photoDeletions)).map((row) => row.photoId)

describe('#42 the sweep deletes the files of every released or expired id', () => {
  test('an expired claim with only the display file written', async () => {
    const photoId = crypto.randomUUID()
    await bucket.write(photoKey(photoId, 'display'), 'half')
    await expire(photoId)

    await sweepPhotos()

    expect(await keysOf(photoId)).toEqual([])
    expect(await pending()).toEqual([])
  })

  test('an expired claim with both files and no find pointing at it', async () => {
    const photoId = await storePhoto()
    await expire(photoId)

    await sweepPhotos()

    expect(await keysOf(photoId)).toEqual([])
    expect(await pending()).toEqual([])
  })

  test('an expired claim with no files at all', async () => {
    const photoId = crypto.randomUUID()
    await expire(photoId)

    await sweepPhotos()

    expect(await pending()).toEqual([])
  })

  test('a released id with its files', async () => {
    const photoId = await storePhoto()
    await release(photoId)

    await sweepPhotos()

    expect(await keysOf(photoId)).toEqual([])
    expect(await pending()).toEqual([])
  })

  test('a claim an upload still holds is left alone, files and row', async () => {
    const photoId = await storePhoto()
    await claim(photoId)

    await sweepPhotos()

    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    expect(await pending()).toEqual([photoId])
  })

  test('the files of a photo a find still points at are never touched', async () => {
    const photoId = await storePhoto()
    const walk = await insertWalk((await signInAs()).userId)
    await insertFind(walk.id, { photoId })
    const gone = await storePhoto()
    await release(gone)

    await sweepPhotos()

    expect(await keysOf(photoId)).toEqual(bothKeys(photoId))
    expect(await keysOf(gone)).toEqual([])
  })
})

describe('#42 a failure leaves nothing the sweep cannot clean up later', () => {
  test('a swap against a find of another account fails and leaves the claim, which the sweep then clears', async () => {
    const { userId } = await signInAs()
    const other = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const photoId = await storePhoto()
    await claim(photoId)

    await expect(swapPhoto(other.userId, walk.id, find.id, photoId)).rejects.toMatchObject({
      status: 404,
    })

    const [row] = await db.select().from(finds).where(eq(finds.id, find.id))
    expect(row?.photoId).toBeNull()
    expect(await pending()).toEqual([photoId])
    await expire(photoId)
    await sweepPhotos()
    expect(await keysOf(photoId)).toEqual([])
    expect(await pending()).toEqual([])
  })

  test('a swap after the claim ran out throws and leaves the find unchanged', async () => {
    const { userId } = await signInAs()
    const walk = await insertWalk(userId)
    const earlier = await storePhoto()
    const find = await insertFind(walk.id, { photoId: earlier })
    const photoId = await storePhoto()
    await expire(photoId)

    await expect(swapPhoto(userId, walk.id, find.id, photoId)).rejects.toThrow()

    const [row] = await db.select().from(finds).where(eq(finds.id, find.id))
    expect(row?.photoId).toBe(earlier)
    expect(await pending()).toEqual([photoId])
  })

  test('a bucket that cannot delete keeps the row and the walk stays deleted, a later sweep clears it', async () => {
    const { userId } = await signInAs()
    const walk = await insertWalk(userId)
    const first = await storePhoto()
    const second = await storePhoto()
    await insertFind(walk.id, { photoId: first })
    await insertFind(walk.id, { photoId: second })

    expect(await deleteWalk(userId, walk.id)).toBe(true)
    expect((await pending()).toSorted()).toEqual([first, second].toSorted())

    await sweepPhotos(bucketWithoutBucket())

    expect((await pending()).toSorted()).toEqual([first, second].toSorted())
    expect(await keysOf(first)).toEqual(bothKeys(first))
    expect(await keysOf(second)).toEqual(bothKeys(second))

    await sweepPhotos()

    expect(await pending()).toEqual([])
    expect(await keysOf(first)).toEqual([])
    expect(await keysOf(second)).toEqual([])
  })

  test('a row another transaction holds is skipped instead of waited for', async () => {
    const held = await storePhoto()
    const free = await storePhoto()
    await release(held)
    await release(free)
    const erased: string[] = []
    const hold = Promise.withResolvers<void>()
    const holding = Promise.withResolvers<void>()

    const first = takeDeletion([], async (photoId) => {
      erased.push(photoId)
      holding.resolve()
      await hold.promise
    })
    await holding.promise
    const second = await takeDeletion([], async (photoId) => {
      erased.push(photoId)
    })
    hold.resolve()
    await first

    expect(erased).toHaveLength(2)
    expect(new Set(erased)).toEqual(new Set([held, free]))
    expect(second?.erased).toBe(true)
    expect(await pending()).toEqual([])
  })
})

describe('#79 deleting a walk deletes its photo files', () => {
  test('the route answers 204 and the files of every find are gone', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const first = await storePhoto()
    const second = await storePhoto()
    await insertFind(walk.id, { photoId: first })
    await insertFind(walk.id, { photoId: second })
    await insertFind(walk.id, { photoId: null })

    const response = await app.request(`/api/walks/${walk.id}`, {
      method: 'DELETE',
      headers: { 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    })

    expect(response.status).toBe(204)
    expect(await keysOf(first)).toEqual([])
    expect(await keysOf(second)).toEqual([])
    expect(await pending()).toEqual([])
  })
})

test('a late write after its claim is swept is recovered from the bucket', async () => {
  const photoId = crypto.randomUUID()
  await reservePhoto(photoId)
  await db
    .update(photoDeletions)
    .set({ claimableUntil: sql`now() - interval '1 minute'` })
    .where(eq(photoDeletions.photoId, photoId))
  await sweepPhotos()
  await writePhoto(photoId, await processPhoto(await plainPng()))
  expect(await keysOf(photoId)).toEqual(bothKeys(photoId))

  await recoverOrphanPhotos(bucket, `photos/${photoId}/`)

  expect(await keysOf(photoId)).toEqual([])
  expect(await pending()).toEqual([])
})

test('slow bucket deletion leaves the database pool available', async () => {
  const ids = Array.from({ length: 10 }, () => crypto.randomUUID())
  for (const photoId of ids) await release(photoId)
  const held = Promise.withResolvers<void>()
  const allStarted = Promise.withResolvers<void>()
  let started = 0
  const deletions = ids.map(() =>
    takeDeletion([], async () => {
      if (++started === ids.length) allStarted.resolve()
      await held.promise
    }),
  )
  try {
    await allStarted.promise
    const databaseAnswered = await Promise.race([
      db.execute(sql`select 1`).then(() => true),
      new Promise<false>((resolve) => setTimeout(() => resolve(false), 1000)),
    ])
    expect(databaseAnswered).toBe(true)
  } finally {
    held.resolve()
    await Promise.all(deletions)
  }
})
