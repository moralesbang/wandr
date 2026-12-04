import { db } from '../db/client.ts'
import { finds, linkFinds, links, routePoints, walks } from '../db/schema.ts'

export const insertWalk = async (
  userId: string,
  values: { title?: string; walkedOn?: string; createdAt?: Date } = {},
) => {
  const [walk] = await db
    .insert(walks)
    .values({ userId, title: 'A walk', walkedOn: '2026-11-21', ...values })
    .returning()
  return walk!
}

export const insertFind = async (
  walkId: string,
  values: {
    lat?: number
    lng?: number
    note?: string | null
    photoId?: string | null
    createdAt?: Date
  } = {},
) => {
  const [find] = await db
    .insert(finds)
    .values({ walkId, lat: 51.5, lng: -0.12, note: 'A red door', ...values })
    .returning()
  return find!
}

export const insertRoute = (walkId: string, points: { lat: number; lng: number; seq?: number }[]) =>
  db
    .insert(routePoints)
    .values(points.map((point, index) => ({ walkId, seq: index, ...point })))
    .returning()

export const insertLink = async (
  walkId: string,
  values: { startPointId?: string; endPointId?: string; findIds?: string[] } = {},
) => {
  const { findIds = [], ...ends } = values
  const [link] = await db
    .insert(links)
    .values({ walkId, token: crypto.randomUUID(), ...ends })
    .returning()
  if (findIds.length > 0) {
    await db.insert(linkFinds).values(findIds.map((findId) => ({ linkId: link!.id, findId })))
  }
  return link!
}
