import {
  type FindChanges,
  type NewFind,
  type NewPhotoFind,
  NoteOrPhotoMessage,
  type Walk,
} from '@wandr/contract'
import { and, eq, sql } from 'drizzle-orm'
import { HTTPException } from 'hono/http-exception'
import { InvalidFields } from '../http/errors.ts'
import { db } from './client.ts'
import { claimPhoto } from './photos.ts'
import { finds, walks } from './schema.ts'
import { findWalk, isUuid, ownWalk } from './walks.ts'

type FindWithPhoto = Omit<NewPhotoFind, 'photo'> & { photoId: string }

const insertFind = (userId: string, walkId: string, find: NewFind | FindWithPhoto) => sql`
  insert into ${finds} (walk_id, lat, lng, note, photo_id)
  select ${walks.id}, ${find.lat}, ${find.lng}, ${find.note || null},
    ${'photoId' in find ? find.photoId : null}
  from ${walks}
  where ${ownWalk(userId, walkId)}
  returning id
`

export const createFind = async (userId: string, walkId: string, find: NewFind) => {
  if (!isUuid(walkId)) return null
  const created = await db.execute(insertFind(userId, walkId, find))
  return created.length ? findWalk(userId, walkId) : null
}

export const createPhotoFind = (userId: string, walkId: string, find: FindWithPhoto) =>
  db.transaction(async (tx) => {
    await claimPhoto(tx, find.photoId)
    const [created] = await tx.execute<{ id: string }>(insertFind(userId, walkId, find))
    if (!created) throw new HTTPException(404)
    return created.id
  })

export const updateFind = async (
  userId: string,
  walkId: string,
  findId: string,
  { lat, lng, note }: FindChanges,
): Promise<Walk | null> => {
  if (!isUuid(walkId) || !isUuid(findId)) return null
  const found = await db.transaction(async (tx) => {
    const [find] = await tx
      .select({ note: finds.note, photoId: finds.photoId })
      .from(finds)
      .innerJoin(walks, eq(walks.id, finds.walkId))
      .where(and(eq(finds.id, findId), ownWalk(userId, walkId)))
      .for('update', { of: finds })
    if (!find) return false
    if (lat === undefined && note === undefined) return true
    const nextNote = note === undefined ? find.note : note || null
    if (nextNote === null && find.photoId === null) {
      throw new InvalidFields([{ path: ['note'], message: NoteOrPhotoMessage }])
    }
    await tx.update(finds).set({ lat, lng, note: nextNote }).where(eq(finds.id, findId))
    return true
  })
  return found ? findWalk(userId, walkId) : null
}

export const deleteFind = async (userId: string, walkId: string, findId: string) => {
  if (!isUuid(walkId) || !isUuid(findId)) return false
  const deleted = await db.execute(sql`
    delete from ${finds}
    using ${walks}
    where ${finds.walkId} = ${walks.id} and ${finds.id} = ${findId} and ${ownWalk(userId, walkId)}
    returning ${finds.id}
  `)
  return deleted.length > 0
}
