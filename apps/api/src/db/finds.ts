import type { NewFind, Walk } from '@wandr/contract'
import { sql } from 'drizzle-orm'
import { db } from './client.ts'
import { finds, walks } from './schema.ts'
import { findWalk, isUuid, ownWalk } from './walks.ts'

export const createFind = async (
  userId: string,
  walkId: string,
  { lat, lng, note }: NewFind,
): Promise<Walk | null> => {
  if (!isUuid(walkId)) return null
  const created = await db.execute(sql`
    insert into ${finds} (walk_id, lat, lng, note)
    select ${walks.id}, ${lat}, ${lng}, ${note || null}
    from ${walks}
    where ${ownWalk(userId, walkId)}
    returning id
  `)
  if (created.length === 0) return null
  return findWalk(userId, walkId)
}
