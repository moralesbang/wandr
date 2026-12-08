import { type NewRoute, NotOnWalkMessage, type Walk } from '@wandr/contract'
import { and, eq, inArray, notInArray, sql } from 'drizzle-orm'
import { InvalidFields } from '../http/errors.ts'
import { db } from './client.ts'
import { routePoints, walks } from './schema.ts'
import { findWalk, isUuid, ownWalk } from './walks.ts'

export const saveRoute = async (
  userId: string,
  walkId: string,
  points: NewRoute,
): Promise<Walk | null> => {
  if (!isUuid(walkId)) return null
  const found = await db.transaction(async (tx) => {
    const [walk] = await tx
      .select({ id: walks.id })
      .from(walks)
      .where(ownWalk(userId, walkId))
      .for('update')
    if (!walk) return false
    const sent = points.flatMap(({ id }) => (id === undefined ? [] : [id]))
    const taken =
      sent.length === 0
        ? []
        : await tx
            .select({ id: routePoints.id, walkId: routePoints.walkId })
            .from(routePoints)
            .where(inArray(routePoints.id, sent))
    const elsewhere = new Set(taken.filter((point) => point.walkId !== walkId).map(({ id }) => id))
    const foreign = points.flatMap(({ id }, index) =>
      id !== undefined && elsewhere.has(id)
        ? [{ path: [index, 'id'], message: NotOnWalkMessage }]
        : [],
    )
    if (foreign.length > 0) throw new InvalidFields(foreign)
    const kept = points.flatMap(({ id }) => (id === undefined ? [] : [id]))
    await tx
      .delete(routePoints)
      .where(and(eq(routePoints.walkId, walkId), notInArray(routePoints.id, kept)))
    if (points.length > 0) {
      await tx
        .insert(routePoints)
        .values(points.map((point, seq) => ({ ...point, walkId, seq })))
        .onConflictDoUpdate({
          target: routePoints.id,
          set: { seq: sql`excluded.seq`, lat: sql`excluded.lat`, lng: sql`excluded.lng` },
          setWhere: sql`${routePoints.walkId} = excluded.walk_id`,
        })
    }
    return true
  })
  return found ? findWalk(userId, walkId) : null
}
