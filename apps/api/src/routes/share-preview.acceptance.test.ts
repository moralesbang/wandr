import { describe, expect, test } from 'bun:test'
import { app } from '../app.ts'
import { insertFind, insertLink, insertRoute, insertWalk } from '../test/journal-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const preview = (cookie: string, walkId: string, body: unknown) =>
  app.request(`/api/walks/${walkId}/share-preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

const at = (minute: number) => new Date(Date.UTC(2026, 10, 21, 10, minute))

const seed = async () => {
  const { userId, cookie } = await signInAs()
  const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })
  const photoId = crypto.randomUUID()
  const photographed = await insertFind(walk.id, {
    lat: 1,
    lng: -1,
    note: null,
    photoId,
    createdAt: at(1),
  })
  const hidden = await insertFind(walk.id, {
    lat: 2,
    lng: -2,
    note: 'Not for sharing',
    photoId: crypto.randomUUID(),
    createdAt: at(2),
  })
  const noted = await insertFind(walk.id, { lat: 3, lng: -3, note: 'A heron', createdAt: at(3) })
  const points = await insertRoute(
    walk.id,
    [10, 20, 30, 40].map((lat) => ({ lat, lng: -lat })),
  )
  const link = await insertLink(walk.id, { findIds: [hidden.id] })
  return { userId, cookie, walk, photoId, photographed, hidden, noted, points, link }
}

describe('AC3, AC5: the preview answers with only what the selection shares', () => {
  test('selected finds once each in walk order, and the stretch in route order', async () => {
    const { userId, cookie, walk, photoId, photographed, hidden, noted, points, link } =
      await seed()
    const [first, second, third, fourth] = points

    const response = await preview(cookie, walk.id, {
      findIds: [noted.id, photographed.id, noted.id],
      stretch: { startId: third!.id, endId: second!.id },
    })

    expect(response.status).toBe(200)
    const raw = await response.text()
    const address = `/api/photos/${photoId}?size=display`
    expect(JSON.parse(raw)).toStrictEqual({
      title: 'Canal loop',
      date: '2026-11-21',
      finds: [
        { lat: 1, lng: -1, note: null, photo: address },
        { lat: 3, lng: -3, note: 'A heron', photo: null },
      ],
      route: [
        { lat: 20, lng: -20 },
        { lat: 30, lng: -30 },
      ],
    })
    const excluded = [
      userId,
      walk.id,
      photographed.id,
      noted.id,
      hidden.id,
      hidden.photoId!,
      hidden.note!,
      first!.id,
      second!.id,
      third!.id,
      fourth!.id,
      link.id,
      link.token,
      photoId,
    ]
    const outsideAddress = raw.replace(address, '')
    for (const value of excluded) expect(outsideAddress).not.toContain(value)
  })

  test('finds without a stretch have an empty route', async () => {
    const { cookie, walk, noted } = await seed()

    const response = await preview(cookie, walk.id, { findIds: [noted.id], stretch: null })

    expect(await response.json()).toMatchObject({ finds: [{ note: 'A heron' }], route: [] })
  })

  test('a stretch without finds has no finds', async () => {
    const { cookie, walk, points } = await seed()
    const stretch = { startId: points[0]!.id, endId: points[1]!.id }

    const response = await preview(cookie, walk.id, { findIds: [], stretch })

    expect(await response.json()).toMatchObject({
      finds: [],
      route: [
        { lat: 10, lng: -10 },
        { lat: 20, lng: -20 },
      ],
    })
  })
})
