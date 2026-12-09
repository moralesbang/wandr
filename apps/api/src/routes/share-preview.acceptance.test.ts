import type { ErrorBody } from '@wandr/contract'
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

const rejected = async (response: Response) => {
  expect(response.status).toBe(400)
  const { error } = (await response.json()) as ErrorBody
  return error.issues
}

describe('AC4: an invalid selection is rejected', () => {
  test('nothing selected, before the walk is read', async () => {
    const { cookie } = await signInAs()

    const response = await preview(cookie, crypto.randomUUID(), { findIds: [], stretch: null })

    expect(await rejected(response)).toEqual([
      { path: [], message: 'Select at least one find or a stretch.' },
    ])
  })
  test('the same point at both ends, even with finds selected', async () => {
    const { cookie, walk, noted, points } = await seed()
    const end = points[1]!.id

    const response = await preview(cookie, walk.id, {
      findIds: [noted.id],
      stretch: { startId: end, endId: end.toUpperCase() },
    })

    expect(await rejected(response)).toEqual([
      { path: ['stretch', 'endId'], message: 'Pick two different points for the stretch.' },
    ])
  })
  test.each([
    ['another walk of the same account', async (userId: string) => userId],
    ['another account', async () => (await signInAs()).userId],
    ['nowhere', async () => null],
  ])('finds and points from %s', async (_, ownerOfTheOtherWalk) => {
    const { userId, cookie, walk, noted, points } = await seed()
    const owner = await ownerOfTheOtherWalk(userId)
    let foreign: { findId: string; startId: string } = {
      findId: crypto.randomUUID(),
      startId: crypto.randomUUID(),
    }
    let foreignEndId: string = crypto.randomUUID()
    if (owner) {
      const other = await insertWalk(owner)
      const find = await insertFind(other.id)
      const [start, end] = await insertRoute(other.id, [
        { lat: 1, lng: 1 },
        { lat: 2, lng: 2 },
      ])
      foreign = { findId: find.id, startId: start!.id }
      foreignEndId = end!.id
    }

    const finds = await preview(cookie, walk.id, {
      findIds: [noted.id, foreign.findId],
      stretch: { startId: foreign.startId, endId: points[0]!.id },
    })
    const end = await preview(cookie, walk.id, {
      findIds: [],
      stretch: { startId: points[0]!.id, endId: foreignEndId },
    })

    expect(await rejected(finds)).toEqual([
      { path: ['findIds', 1], message: 'This find is not on this walk.' },
      { path: ['stretch', 'startId'], message: 'This point is not on this walk.' },
    ])
    expect(await rejected(end)).toEqual([
      { path: ['stretch', 'endId'], message: 'This point is not on this walk.' },
    ])
  })
  test.each([
    ['a find ID that is not a UUID', { findIds: ['heron'], stretch: null }, ['findIds', 0]],
    [
      'a stretch with a single end',
      { findIds: [], stretch: { startId: crypto.randomUUID() } },
      ['stretch', 'endId'],
    ],
  ])('%s', async (_, body, path) => {
    const { cookie, walk } = await seed()

    const response = await preview(cookie, walk.id, body)

    expect((await rejected(response))?.map((issue) => issue.path)).toEqual([path])
  })

  test("another account gets an unknown walk's 404, even with its real IDs", async () => {
    const { walk, noted, points } = await seed()
    const { cookie } = await signInAs()
    const body = {
      findIds: [noted.id],
      stretch: { startId: points[0]!.id, endId: points[1]!.id },
    }

    const theirs = await preview(cookie, walk.id, body)
    const unknown = await preview(cookie, crypto.randomUUID(), body)

    expect(theirs.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(await theirs.json()).toEqual(await unknown.json())
  })
})
