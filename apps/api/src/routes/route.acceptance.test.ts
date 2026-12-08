import { describe, expect, test } from 'bun:test'
import type { ErrorBody, Walk } from '@wandr/contract'
import { asc } from 'drizzle-orm'
import * as fc from 'fast-check'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { links, routePoints } from '../db/schema.ts'
import { insertLink, insertRoute, insertWalk } from '../test/journal-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const NOT_ON_WALK = 'This point is not on this walk.'

const saveRoute = (cookie: string, walkId: string, body: unknown) =>
  app.request(`/api/walks/${walkId}/route`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

const getWalk = async (cookie: string, walkId: string) =>
  (await (
    await app.request(`/api/walks/${walkId}`, { headers: { Cookie: cookie } })
  ).json()) as Walk

const allPoints = () =>
  db.select().from(routePoints).orderBy(asc(routePoints.walkId), asc(routePoints.seq))

describe('AC1: PUT replaces the route with the points in the order sent', () => {
  test('the response and a later GET list the points in the order sent', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    await insertRoute(walk.id, [{ lat: 1, lng: 1 }])

    const response = await saveRoute(cookie, walk.id, [
      { lat: 30, lng: 3 },
      { lat: 10, lng: 1 },
      { lat: 20, lng: 2 },
    ])

    expect(response.status).toBe(200)
    const saved = (await response.json()) as Walk
    const expected = [
      { id: expect.any(String), lat: 30, lng: 3 },
      { id: expect.any(String), lat: 10, lng: 1 },
      { id: expect.any(String), lat: 20, lng: 2 },
    ]
    expect(saved.route).toEqual(expected)
    expect((await getWalk(cookie, walk.id)).route).toEqual(saved.route)
  })
})

describe('AC2: a point sent with its ID keeps it, one without gets a new ID, seq follows the order', () => {
  test('kept points move to their new place, a new point gets an ID, and an unsent point is gone', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const [a, b, c] = await insertRoute(walk.id, [
      { lat: 1, lng: 1 },
      { lat: 2, lng: 2 },
      { lat: 3, lng: 3 },
    ])

    const response = await saveRoute(cookie, walk.id, [
      { id: c!.id, lat: 3.5, lng: 3.5 },
      { lat: 9, lng: 9 },
      { id: a!.id, lat: 1, lng: 1 },
    ])

    const { route } = (await response.json()) as Walk
    expect(route).toEqual([
      { id: c!.id, lat: 3.5, lng: 3.5 },
      { id: expect.any(String), lat: 9, lng: 9 },
      { id: a!.id, lat: 1, lng: 1 },
    ])
    expect([a!.id, b!.id, c!.id]).not.toContain(route[1]!.id)
    expect((await allPoints()).map(({ id, seq }) => ({ id, seq }))).toEqual([
      { id: c!.id, seq: 0 },
      { id: route[1]!.id, seq: 1 },
      { id: a!.id, seq: 2 },
    ])
  })

  test('a kept point that ends the link still ends it', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const [start, end] = await insertRoute(walk.id, [
      { lat: 1, lng: 1 },
      { lat: 2, lng: 2 },
    ])
    await insertLink(walk.id, { startPointId: start!.id, endPointId: end!.id })

    await saveRoute(cookie, walk.id, [
      { id: end!.id, lat: 2, lng: 2 },
      { lat: 5, lng: 5 },
      { id: start!.id, lat: 1.5, lng: 1.5 },
    ])

    const [link] = await db.select().from(links)
    expect(link).toMatchObject({ startPointId: start!.id, endPointId: end!.id })
  })
})

describe('AC3: a point ID that belongs to another walk gets 400 and saves nothing', () => {
  test.each([
    ['an ID from another walk of the same account', async (userId: string) => userId],
    ['an ID from another account', async () => (await signInAs()).userId],
  ])('%s', async (_case, ownerOf) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    await insertRoute(walk.id, [{ lat: 1, lng: 1 }])
    const other = await insertWalk(await ownerOf(userId))
    const [foreign] = await insertRoute(other.id, [{ lat: 7, lng: 7 }])
    const before = await allPoints()

    const response = await saveRoute(cookie, walk.id, [
      { lat: 2, lng: 2 },
      { id: foreign!.id, lat: 8, lng: 8 },
    ])

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error).toEqual({
      code: 'bad_request',
      message: 'Some fields need another look.',
      issues: [{ path: [1, 'id'], message: NOT_ON_WALK }],
    })
    expect(await allPoints()).toEqual(before)
  })

  test('the same ID sent twice gets 400 and saves nothing', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const before = await insertRoute(walk.id, [{ lat: 1, lng: 1 }])
    const id = before[0]!.id

    const response = await saveRoute(cookie, walk.id, [
      { id, lat: 1, lng: 1 },
      { id, lat: 2, lng: 2 },
    ])

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.issues).toEqual([{ path: [1, 'id'], message: 'Each point appears once.' }])
    expect(await allPoints()).toEqual(before)
  })
})

describe('D1: an ID the server has never seen is stored as a new point', () => {
  test('a point sent with an unknown ID keeps that ID', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    await insertRoute(walk.id, [{ lat: 1, lng: 1 }])
    const id = crypto.randomUUID()

    const response = await saveRoute(cookie, walk.id, [{ id, lat: 2, lng: 2 }])

    expect(response.status).toBe(200)
    expect(((await response.json()) as Walk).route).toEqual([{ id, lat: 2, lng: 2 }])
    expect((await allPoints()).map((point) => [point.id, point.seq])).toEqual([[id, 0]])
  })
})

describe('AC4: an empty list clears the route', () => {
  test('the walk has no route left', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    await insertRoute(walk.id, [
      { lat: 1, lng: 1 },
      { lat: 2, lng: 2 },
    ])

    const response = await saveRoute(cookie, walk.id, [])

    expect(response.status).toBe(200)
    expect(((await response.json()) as Walk).route).toEqual([])
    expect(await allPoints()).toEqual([])
  })
})

describe('Any reorder, drop and insert comes back exactly as sent', () => {
  test('a later GET lists the sent points in order, kept ones with their IDs', async () => {
    const { userId, cookie } = await signInAs()
    const spot = fc.record({
      lat: fc.double({ min: -90, max: 90, noNaN: true }).filter((lat) => !Object.is(lat, -0)),
      lng: fc.double({ min: -180, max: 180, noNaN: true }).filter((lng) => !Object.is(lng, -0)),
    })
    const edit = fc
      .tuple(fc.array(spot, { minLength: 1, maxLength: 15 }), fc.array(spot, { maxLength: 10 }))
      .chain(([stored, added]) =>
        fc
          .tuple(
            fc.shuffledSubarray(
              stored.map((_, index) => index),
              { minLength: 0 },
            ),
            fc.array(spot, { minLength: stored.length, maxLength: stored.length }),
          )
          .chain(([keptIndexes, moved]) => {
            const sent = [
              ...keptIndexes.map((index) => ({ index, ...moved[index]! })),
              ...added.map((point) => ({ index: undefined, ...point })),
            ]
            return fc
              .shuffledSubarray(sent, { minLength: sent.length, maxLength: sent.length })
              .map((order) => ({ stored, order }))
          }),
      )

    await fc.assert(
      fc.asyncProperty(edit, async ({ stored, order }) => {
        const walk = await insertWalk(userId)
        const inserted = await insertRoute(walk.id, stored)
        const body = order.map(({ index, lat, lng }) =>
          index === undefined ? { lat, lng } : { id: inserted[index]!.id, lat, lng },
        )

        expect((await saveRoute(cookie, walk.id, body)).status).toBe(200)

        const { route } = await getWalk(cookie, walk.id)
        expect(route.map(({ lat, lng }) => ({ lat, lng }))).toEqual(
          body.map(({ lat, lng }) => ({ lat, lng })),
        )
        body.forEach((sent, position) => {
          if (sent.id !== undefined) expect(route[position]!.id).toBe(sent.id)
        })
        expect(new Set(route.map(({ id }) => id)).size).toBe(route.length)
      }),
      { numRuns: 25 },
    )
  })
})
