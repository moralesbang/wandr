import type { NewWalk, Walk } from '@wandr/contract'
import { and, asc, eq } from 'drizzle-orm'
import { db } from './client.ts'
import { finds, linkFinds, routePoints, walks } from './schema.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Why: SPEC-walks-api D3
const isUuid = (id: string) => UUID.test(id)

const ownWalk = (userId: string, walkId: string) =>
  and(eq(walks.id, walkId), eq(walks.userId, userId))

// Why: API-003, SPEC-walks-api D1
export const findWalk = async (userId: string, walkId: string): Promise<Walk | null> => {
  if (!isUuid(walkId)) return null
  const walk = await db.query.walks.findFirst({
    where: ownWalk(userId, walkId),
    with: {
      finds: { orderBy: [asc(finds.createdAt), asc(finds.id)] },
      routePoints: { orderBy: [asc(routePoints.seq)] },
      link: { with: { linkFinds: { orderBy: [asc(linkFinds.findId)] } } },
    },
  })
  if (!walk) return null
  return {
    id: walk.id,
    title: walk.title,
    date: walk.walkedOn,
    finds: walk.finds.map(({ id, lat, lng, note, photoId }) => ({ id, lat, lng, note, photoId })),
    route: walk.routePoints.map(({ id, lat, lng }) => ({ id, lat, lng })),
    link: walk.link && {
      token: walk.link.token,
      startPointId: walk.link.startPointId,
      endPointId: walk.link.endPointId,
      findIds: walk.link.linkFinds.map(({ findId }) => findId),
    },
  }
}

// Why: API-003
export const createWalk = async (userId: string, { title, date }: NewWalk): Promise<Walk> => {
  const [walk] = await db
    .insert(walks)
    .values({ userId, title, walkedOn: date })
    .returning({ id: walks.id, title: walks.title, date: walks.walkedOn })
  return { ...walk!, finds: [], route: [], link: null }
}
