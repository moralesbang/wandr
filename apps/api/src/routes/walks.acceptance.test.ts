import { describe, expect, test } from 'bun:test'
import type { ErrorBody, Walk, WalkSummary } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import * as fc from 'fast-check'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { finds, linkFinds, links, routePoints, walks } from '../db/schema.ts'
import { insertFind, insertLink, insertRoute, insertWalk } from '../test/journal-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const NOT_FOUND = { error: { code: 'not_found', message: 'Not found.' } }

const createWalk = (cookie: string, body: unknown) =>
  app.request('/api/walks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

const getWalk = (cookie: string, walkId: string) =>
  app.request(`/api/walks/${walkId}`, { headers: { Cookie: cookie } })

describe('AC1: POST /api/walks creates a walk with a title and a date for the signed-in user', () => {
  test('a title and a date give 201 with the walk, its title trimmed and nothing under it yet', async () => {
    const { userId, cookie } = await signInAs()

    const response = await createWalk(cookie, { title: '  Canal loop  ', date: '2026-11-21' })

    expect(response.status).toBe(201)
    const walk = (await response.json()) as Walk
    expect(walk).toEqual({
      id: expect.any(String),
      title: 'Canal loop',
      date: '2026-11-21',
      finds: [],
      route: [],
      link: null,
    })
    const [row] = await db.select().from(walks).where(eq(walks.id, walk.id))
    expect(row).toMatchObject({ userId, title: 'Canal loop', walkedOn: '2026-11-21' })
  })

  test.each([
    ['an empty title', { title: '', date: '2026-11-21' }, ['title'], 'Give your walk a name.'],
    ['a blank title', { title: '   ', date: '2026-11-21' }, ['title'], 'Give your walk a name.'],
    [
      'a title over 120 characters',
      { title: 'a'.repeat(121), date: '2026-11-21' },
      ['title'],
      'Keep the name under 120 characters.',
    ],
    ['an empty date', { title: 'Canal loop', date: '' }, ['date'], 'Pick the day of the walk.'],
    ['no title', { date: '2026-11-21' }, ['title'], undefined],
    ['no date', { title: 'Canal loop' }, ['date'], undefined],
    [
      'a date that does not exist',
      { title: 'Canal loop', date: '2026-02-30' },
      ['date'],
      undefined,
    ],
    ['a date in another format', { title: 'Canal loop', date: '30/11/2026' }, ['date'], undefined],
  ])('%s gets 400 and creates nothing', async (_case, body, path, message) => {
    const { cookie } = await signInAs()

    const response = await createWalk(cookie, body)

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.code).toBe('bad_request')
    expect(error.issues).toContainEqual(
      message ? { path, message } : { path, message: expect.any(String) },
    )
    expect(await db.select().from(walks)).toEqual([])
  })
})

describe('GET /api/walks/:walkId returns the walk with its finds, route and link', () => {
  test('finds come in the order added, the route by its sequence, and the link with its ends and finds', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })
    const later = await insertFind(walk.id, {
      lat: 51.52,
      lng: -0.11,
      note: 'Iron gate',
      createdAt: new Date('2026-11-21T10:05:00Z'),
    })
    const first = await insertFind(walk.id, {
      lat: 51.51,
      lng: -0.1,
      note: 'Blue door',
      createdAt: new Date('2026-11-21T10:00:00Z'),
    })
    const [start, end] = await insertRoute(walk.id, [
      { lat: 51.5, lng: -0.1 },
      { lat: 51.53, lng: -0.12 },
    ])
    await insertLink(walk.id, {
      startPointId: start!.id,
      endPointId: end!.id,
      findIds: [first.id],
    })

    const response = await getWalk(cookie, walk.id)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      id: walk.id,
      title: 'Canal loop',
      date: '2026-11-21',
      finds: [
        { id: first.id, lat: 51.51, lng: -0.1, note: 'Blue door', photoId: null },
        { id: later.id, lat: 51.52, lng: -0.11, note: 'Iron gate', photoId: null },
      ],
      route: [
        { id: start!.id, lat: 51.5, lng: -0.1 },
        { id: end!.id, lat: 51.53, lng: -0.12 },
      ],
      link: {
        token: expect.any(String),
        startPointId: start!.id,
        endPointId: end!.id,
        findIds: [first.id],
      },
    })
  })

  test('the route comes back in sequence order, whatever order its points were stored in', async () => {
    const { userId, cookie } = await signInAs()
    const stored = fc.uniqueArray(
      fc.record({
        seq: fc.integer({ min: 0, max: 1_000_000 }),
        lat: fc.double({ min: -90, max: 90, noNaN: true }),
        lng: fc.double({ min: -180, max: 180, noNaN: true }),
      }),
      { selector: (point) => point.seq, minLength: 2, maxLength: 30 },
    )

    await fc.assert(
      fc.asyncProperty(stored, async (points) => {
        const walk = await insertWalk(userId)
        const inserted = await insertRoute(walk.id, points)

        const { route } = (await (await getWalk(cookie, walk.id)).json()) as Walk

        const bySeq = inserted.toSorted((a, b) => a.seq - b.seq)
        expect(route.map(({ id }) => id)).toEqual(bySeq.map(({ id }) => id))
      }),
      { numRuns: 25 },
    )
  })

  test.each([
    ['an unknown walk', crypto.randomUUID()],
    ['a walk ID that is not a UUID', 'not-a-uuid'],
  ])('%s gets 404', async (_case, walkId) => {
    const { cookie } = await signInAs()

    const response = await getWalk(cookie, walkId)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
  })
})

const listWalks = (cookie: string) => app.request('/api/walks', { headers: { Cookie: cookie } })

describe("AC2: GET /api/walks lists only the user's walks, newest first, with what the journal and the map need", () => {
  test('a user with no walks gets an empty list', async () => {
    const { cookie } = await signInAs()

    const response = await listWalks(cookie)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  test("another account's walks never appear", async () => {
    const other = await signInAs()
    await insertWalk(other.userId, { title: 'Not mine' })
    const { userId, cookie } = await signInAs()
    const mine = await insertWalk(userId, { title: 'Mine' })

    const walksListed = (await (await listWalks(cookie)).json()) as WalkSummary[]

    expect(walksListed.map(({ id }) => id)).toEqual([mine.id])
  })

  test('walks come by date, newest first, and by creation, newest first, on the same date', async () => {
    const { userId, cookie } = await signInAs()
    const older = await insertWalk(userId, { walkedOn: '2026-11-20' })
    const sameDayFirst = await insertWalk(userId, {
      walkedOn: '2026-11-21',
      createdAt: new Date('2026-11-21T09:00:00Z'),
    })
    const sameDayLater = await insertWalk(userId, {
      walkedOn: '2026-11-21',
      createdAt: new Date('2026-11-21T18:00:00Z'),
    })
    const newest = await insertWalk(userId, { walkedOn: '2026-11-28' })

    const walksListed = (await (await listWalks(cookie)).json()) as WalkSummary[]

    expect(walksListed.map(({ id }) => id)).toEqual([
      newest.id,
      sameDayLater.id,
      sameDayFirst.id,
      older.id,
    ])
  })

  test('each walk has its find count, whether it has a link, and the bounds of its finds and route', async () => {
    const { userId, cookie } = await signInAs()
    const full = await insertWalk(userId, { title: 'Full', walkedOn: '2026-11-22' })
    await insertFind(full.id, { lat: 51.51, lng: -0.1 })
    await insertFind(full.id, { lat: 51.53, lng: -0.14 })
    await insertRoute(full.id, [
      { lat: 51.5, lng: -0.12 },
      { lat: 51.52, lng: -0.09 },
    ])
    await insertLink(full.id)
    const routeOnly = await insertWalk(userId, { title: 'Route only', walkedOn: '2026-11-21' })
    await insertRoute(routeOnly.id, [{ lat: 48.85, lng: 2.35 }])
    const empty = await insertWalk(userId, { title: 'Empty', walkedOn: '2026-11-20' })

    const response = await listWalks(cookie)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([
      {
        id: full.id,
        title: 'Full',
        date: '2026-11-22',
        findCount: 2,
        hasLink: true,
        bounds: { south: 51.5, west: -0.14, north: 51.53, east: -0.09 },
      },
      {
        id: routeOnly.id,
        title: 'Route only',
        date: '2026-11-21',
        findCount: 0,
        hasLink: false,
        bounds: { south: 48.85, west: 2.35, north: 48.85, east: 2.35 },
      },
      {
        id: empty.id,
        title: 'Empty',
        date: '2026-11-20',
        findCount: 0,
        hasLink: false,
        bounds: null,
      },
    ])
  })
})

const patchWalk = (cookie: string, walkId: string, body: unknown) =>
  app.request(`/api/walks/${walkId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

const deleteWalk = (cookie: string, walkId: string) =>
  app.request(`/api/walks/${walkId}`, {
    method: 'DELETE',
    headers: { Cookie: cookie, 'Sec-Fetch-Site': 'same-origin' },
  })

describe('AC3: PATCH edits the title and the date; DELETE removes the walk with its finds, route and link', () => {
  test.each([
    ['the title', { title: '  River walk ' }, { title: 'River walk', date: '2026-11-21' }],
    ['the date', { date: '2026-11-25' }, { title: 'Canal loop', date: '2026-11-25' }],
    [
      'both',
      { title: 'River walk', date: '2026-11-25' },
      { title: 'River walk', date: '2026-11-25' },
    ],
    ['nothing', {}, { title: 'Canal loop', date: '2026-11-21' }],
  ])('a PATCH of %s answers 200 with the walk as it now is', async (_case, body, expected) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })
    const find = await insertFind(walk.id)

    const response = await patchWalk(cookie, walk.id, body)

    expect(response.status).toBe(200)
    const updated = (await response.json()) as Walk
    expect(updated).toMatchObject({ id: walk.id, ...expected, route: [], link: null })
    expect(updated.finds.map(({ id }) => id)).toEqual([find.id])
    expect(await (await getWalk(cookie, walk.id)).json()).toEqual(updated)
  })

  test.each([
    ['a blank title', { title: '  ' }, ['title'], 'Give your walk a name.'],
    [
      'a title over 120 characters',
      { title: 'a'.repeat(121) },
      ['title'],
      'Keep the name under 120 characters.',
    ],
    ['an invalid date', { date: '2026-13-01' }, ['date'], undefined],
  ])('a PATCH with %s gets 400 and changes nothing', async (_case, body, path, message) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })

    const response = await patchWalk(cookie, walk.id, body)

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.issues).toContainEqual(
      message ? { path, message } : { path, message: expect.any(String) },
    )
    const [row] = await db.select().from(walks).where(eq(walks.id, walk.id))
    expect(row).toMatchObject({ title: 'Canal loop', walkedOn: '2026-11-21' })
  })

  test('DELETE answers 204 and leaves no find, route point, link or link selection of the walk', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const [start] = await insertRoute(walk.id, [{ lat: 51.5, lng: -0.1 }])
    await insertLink(walk.id, { startPointId: start!.id, findIds: [find.id] })
    const kept = await insertWalk(userId, { title: 'Kept' })
    await insertFind(kept.id)

    const response = await deleteWalk(cookie, walk.id)

    expect(response.status).toBe(204)
    expect((await getWalk(cookie, walk.id)).status).toBe(404)
    expect(await db.select().from(walks)).toEqual([expect.objectContaining({ id: kept.id })])
    expect(await db.select().from(finds)).toEqual([expect.objectContaining({ walkId: kept.id })])
    expect(await db.select().from(routePoints)).toEqual([])
    expect(await db.select().from(links)).toEqual([])
    expect(await db.select().from(linkFinds)).toEqual([])
  })

  test.each([
    ['PATCH', (cookie: string) => patchWalk(cookie, crypto.randomUUID(), { title: 'River walk' })],
    ['PATCH with a walk ID that is not a UUID', (cookie: string) => patchWalk(cookie, 'nope', {})],
    ['DELETE', (cookie: string) => deleteWalk(cookie, crypto.randomUUID())],
    ['DELETE with a walk ID that is not a UUID', (cookie: string) => deleteWalk(cookie, 'nope')],
  ])('%s of an unknown walk gets 404', async (_case, send) => {
    const { cookie } = await signInAs()

    const response = await send(cookie)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
  })
})
