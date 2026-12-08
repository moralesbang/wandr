import type { NewWalk, Walk, WalkChanges, WalkSummary } from '@wandr/contract'
import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from './client.ts'
import { finds, linkFinds, links, routePoints, walks } from './schema.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (id: string) => UUID.test(id)

export const ownWalk = (userId: string, walkId: string) =>
  and(eq(walks.id, walkId), eq(walks.userId, userId))

export const ownsWalk = async (userId: string, walkId: string) => {
  if (!isUuid(walkId)) return false
  const [walk] = await db.select({ id: walks.id }).from(walks).where(ownWalk(userId, walkId))
  return walk !== undefined
}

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

export const updateWalk = async (
  userId: string,
  walkId: string,
  { title, date }: WalkChanges,
): Promise<Walk | null> => {
  if (!isUuid(walkId)) return null
  if (title !== undefined || date !== undefined) {
    const updated = await db
      .update(walks)
      .set({ title, walkedOn: date })
      .where(ownWalk(userId, walkId))
      .returning({ id: walks.id })
    if (updated.length === 0) return null
  }
  return findWalk(userId, walkId)
}

export const deleteWalk = async (userId: string, walkId: string) => {
  if (!isUuid(walkId)) return false
  const deleted = await db.delete(walks).where(ownWalk(userId, walkId)).returning({ id: walks.id })
  return deleted.length > 0
}

export const createWalk = async (userId: string, { title, date }: NewWalk): Promise<Walk> => {
  const [walk] = await db
    .insert(walks)
    .values({ userId, title, walkedOn: date })
    .returning({ id: walks.id, title: walks.title, date: walks.walkedOn })
  return { ...walk!, finds: [], route: [], link: null }
}

type SummaryRow = {
  id: string
  title: string
  date: string
  findCount: number
  hasLink: boolean
  south: number | null
  west: number | null
  north: number | null
  east: number | null
}

export const listWalks = async (userId: string): Promise<WalkSummary[]> => {
  const rows = (await db.execute(sql`
    select
      ${walks.id} as "id",
      ${walks.title} as "title",
      to_char(${walks.walkedOn}, 'YYYY-MM-DD') as "date",
      (select count(*)::int from ${finds} where ${finds.walkId} = ${walks.id}) as "findCount",
      exists (select 1 from ${links} where ${links.walkId} = ${walks.id}) as "hasLink",
      bounds.south, bounds.west, bounds.north, bounds.east
    from ${walks}
    left join lateral (
      select min(lat) as south, min(lng) as west, max(lat) as north, max(lng) as east
      from (
        select ${finds.lat} as lat, ${finds.lng} as lng from ${finds} where ${finds.walkId} = ${walks.id}
        union all
        select ${routePoints.lat}, ${routePoints.lng} from ${routePoints} where ${routePoints.walkId} = ${walks.id}
      ) as points
    ) as bounds on true
    where ${walks.userId} = ${userId}
    order by ${walks.walkedOn} desc, ${walks.createdAt} desc, ${walks.id} desc
  `)) as SummaryRow[]
  return rows.map(({ south, west, north, east, ...walk }) => ({
    ...walk,
    bounds: south === null ? null : { south, west: west!, north: north!, east: east! },
  }))
}
