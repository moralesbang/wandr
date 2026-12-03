import { describe, expect, test } from 'bun:test'
import type { ErrorBody, Walk } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { finds } from '../db/schema.ts'
import { insertFind, insertWalk } from '../test/journal-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const NOT_FOUND = { error: { code: 'not_found', message: 'Not found.' } }
const NOTE_OR_PHOTO = 'A find needs a note or a photo.'
const SPOT = 'Pick a spot on the map.'

const createFind = (cookie: string, walkId: string, body: unknown) =>
  app.request(`/api/walks/${walkId}/finds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

describe('AC1: POST /api/walks/:walkId/finds creates a find with a position and a note', () => {
  test('a valid find gives 201 with the whole walk, the note trimmed and the row stored', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })

    const response = await createFind(cookie, walk.id, {
      lat: 51.5,
      lng: -0.12,
      note: '  A red door  ',
    })

    expect(response.status).toBe(201)
    const body = (await response.json()) as Walk
    expect(body).toEqual({
      id: walk.id,
      title: 'Canal loop',
      date: '2026-11-21',
      finds: [{ id: expect.any(String), lat: 51.5, lng: -0.12, note: 'A red door', photoId: null }],
      route: [],
      link: null,
    })
    const [row] = await db.select().from(finds).where(eq(finds.id, body.finds[0]!.id))
    expect(row).toMatchObject({ walkId: walk.id, lat: 51.5, lng: -0.12, note: 'A red door' })
  })

  test.each([
    ['a latitude above 90', { lat: 90.1, lng: 0, note: 'x' }, ['lat'], SPOT],
    ['a latitude below -90', { lat: -90.1, lng: 0, note: 'x' }, ['lat'], SPOT],
    ['a longitude above 180', { lat: 0, lng: 180.1, note: 'x' }, ['lng'], SPOT],
    ['a longitude below -180', { lat: 0, lng: -180.1, note: 'x' }, ['lng'], SPOT],
    ['a latitude that is not a number', { lat: '51.5', lng: 0, note: 'x' }, ['lat'], SPOT],
    ['no longitude', { lat: 0, note: 'x' }, ['lng'], SPOT],
    ['an empty note', { lat: 0, lng: 0, note: '' }, ['note'], NOTE_OR_PHOTO],
    ['a whitespace-only note', { lat: 0, lng: 0, note: '   ' }, ['note'], NOTE_OR_PHOTO],
    ['no note', { lat: 0, lng: 0 }, ['note'], NOTE_OR_PHOTO],
    [
      'a photoId and no note',
      { lat: 0, lng: 0, photoId: crypto.randomUUID() },
      ['note'],
      NOTE_OR_PHOTO,
    ],
    [
      'a note over 2000 characters',
      { lat: 0, lng: 0, note: 'a'.repeat(2001) },
      ['note'],
      'Keep the note under 2000 characters.',
    ],
  ])('%s gets 400 at the field and writes nothing', async (_case, body, path, message) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)

    const response = await createFind(cookie, walk.id, body)

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.code).toBe('bad_request')
    expect(error.issues).toEqual([{ path, message }])
    expect(await db.select().from(finds)).toEqual([])
  })

  test('the database rejects a find with neither a note nor a photo', async () => {
    const { userId } = await signInAs()
    const walk = await insertWalk(userId)

    await expect(insertFind(walk.id, { note: null, photoId: null })).rejects.toThrow()
  })
})

describe('D5: POST on a walk that is not yours gets the same 404 as an unknown one', () => {
  test.each([
    ['an unknown walkId', async () => crypto.randomUUID()],
    ['a malformed walkId', async () => 'not-a-uuid'],
    ["another account's walk", async () => (await insertWalk((await signInAs()).userId)).id],
  ])('%s gets 404 and writes nothing', async (_case, walkIdOf) => {
    const { cookie } = await signInAs()
    const walkId = await walkIdOf()

    const response = await createFind(cookie, walkId, { lat: 0, lng: 0, note: 'x' })

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
    expect(await db.select().from(finds)).toEqual([])
  })
})

describe('AC4: GET /api/walks/:walkId returns the finds in the order they were created', () => {
  test('two finds added by POST come back first to last', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)

    await createFind(cookie, walk.id, { lat: 10, lng: 10, note: 'First' })
    await createFind(cookie, walk.id, { lat: 20, lng: 20, note: 'Second' })
    const response = await app.request(`/api/walks/${walk.id}`, { headers: { Cookie: cookie } })

    const { finds: listed } = (await response.json()) as Walk
    expect(listed.map(({ note }) => note)).toEqual(['First', 'Second'])
  })
})
