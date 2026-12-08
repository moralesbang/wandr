import { type Walk, NoteOrPhotoMessage } from '@wandr/contract'
import { and, eq, gt, inArray, isNull, lt, notInArray, or, sql } from 'drizzle-orm'
import { HTTPException } from 'hono/http-exception'
import { InvalidFields } from '../http/errors.ts'
import { db } from './client.ts'
import { finds, photoDeletions, walks } from './schema.ts'
import { findWalk, isUuid, ownWalk } from './walks.ts'

const ownFind = (userId: string, walkId: string, findId: string) =>
  and(eq(finds.id, findId), ownWalk(userId, walkId))

export const ownsFind = async (userId: string, walkId: string, findId: string) => {
  if (!isUuid(walkId) || !isUuid(findId)) return false
  const rows = await db
    .select({ id: finds.id })
    .from(finds)
    .innerJoin(walks, eq(walks.id, finds.walkId))
    .where(ownFind(userId, walkId, findId))
  return rows.length > 0
}

export const ownsPhoto = async (userId: string, photoId: string) => {
  if (!isUuid(photoId)) return false
  const rows = await db
    .select({ id: finds.id })
    .from(finds)
    .innerJoin(walks, eq(walks.id, finds.walkId))
    .where(and(eq(finds.photoId, photoId), eq(walks.userId, userId)))
  return rows.length > 0
}

export const reservePhoto = async (photoId: string) => {
  await db
    .insert(photoDeletions)
    .values({ photoId, claimableUntil: sql`now() + interval '15 minutes'` })
}

export const trackUnclaimedPhoto = async (photoId: string) => {
  await db.insert(photoDeletions).values({ photoId }).onConflictDoNothing()
}

export const trackedPhotoIds = async (photoIds: string[]) => {
  if (photoIds.length === 0) return new Set<string>()
  return db.transaction(
    async (tx) => {
      const active = await tx
        .select({ photoId: finds.photoId })
        .from(finds)
        .where(inArray(finds.photoId, photoIds))
      const pending = await tx
        .select({ photoId: photoDeletions.photoId })
        .from(photoDeletions)
        .where(inArray(photoDeletions.photoId, photoIds))
      return new Set([
        ...active.map(({ photoId }) => photoId),
        ...pending.map(({ photoId }) => photoId),
      ])
    },
    { isolationLevel: 'repeatable read' },
  )
}

export class ExpiredPhotoClaim extends Error {}

type PhotoTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export const claimPhoto = async (tx: PhotoTransaction, photoId: string) => {
  const claimed = await tx
    .delete(photoDeletions)
    .where(and(eq(photoDeletions.photoId, photoId), gt(photoDeletions.claimableUntil, sql`now()`)))
    .returning({ photoId: photoDeletions.photoId })
  if (claimed.length === 0) throw new ExpiredPhotoClaim(`The claim on photo ${photoId} ran out`)
}

export const swapPhoto = (userId: string, walkId: string, findId: string, photoId: string) =>
  db.transaction(async (tx) => {
    await claimPhoto(tx, photoId)
    const swapped = await tx
      .update(finds)
      .set({ photoId })
      .from(walks)
      .where(and(eq(walks.id, finds.walkId), ownFind(userId, walkId, findId)))
      .returning({ id: finds.id })
    if (swapped.length === 0) throw new HTTPException(404)
  })

export const removePhoto = async (
  userId: string,
  walkId: string,
  findId: string,
): Promise<Walk | null> => {
  if (!isUuid(walkId) || !isUuid(findId)) return null
  const found = await db.transaction(async (tx) => {
    const [find] = await tx
      .select({ note: finds.note, photoId: finds.photoId })
      .from(finds)
      .innerJoin(walks, eq(walks.id, finds.walkId))
      .where(ownFind(userId, walkId, findId))
      .for('update', { of: finds })
    if (!find) return false
    if (find.photoId === null) return true
    if (find.note === null) {
      throw new InvalidFields([{ path: ['note'], message: NoteOrPhotoMessage }])
    }
    await tx.update(finds).set({ photoId: null }).where(eq(finds.id, findId))
    return true
  })
  return found ? findWalk(userId, walkId) : null
}

type Erased = { photoId: string; erased: boolean }

export const takeDeletion = async (
  skip: string[],
  erase: (photoId: string) => Promise<void>,
): Promise<Erased | null> => {
  const next = await db.transaction(async (tx) => {
    const [candidate] = await tx
      .select({ photoId: photoDeletions.photoId })
      .from(photoDeletions)
      .where(
        and(
          or(isNull(photoDeletions.claimableUntil), lt(photoDeletions.claimableUntil, sql`now()`)),
          or(isNull(photoDeletions.leasedUntil), lt(photoDeletions.leasedUntil, sql`now()`)),
          skip.length > 0 ? notInArray(photoDeletions.photoId, skip) : undefined,
        ),
      )
      .limit(1)
      .for('update', { skipLocked: true })
    if (!candidate) return null
    await tx
      .update(photoDeletions)
      .set({ leasedUntil: sql`now() + interval '1 minute'` })
      .where(eq(photoDeletions.photoId, candidate.photoId))
    return candidate.photoId
  })
  if (!next) return null
  try {
    await erase(next)
  } catch (error) {
    console.error(`Could not erase photo ${next}`, error)
    await db
      .update(photoDeletions)
      .set({ leasedUntil: null })
      .where(eq(photoDeletions.photoId, next))
    return { photoId: next, erased: false }
  }
  await db.delete(photoDeletions).where(eq(photoDeletions.photoId, next))
  return { photoId: next, erased: true }
}
