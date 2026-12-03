import { describe, expect, test } from 'bun:test'
import type { ErrorBody, Walk } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { finds, linkFinds, links } from '../db/schema.ts'
import { insertFind, insertLink, insertWalk } from '../test/journal-fixtures.ts'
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

const updateFind = (cookie: string, walkId: string, findId: string, body: unknown) =>
  app.request(`/api/walks/${walkId}/finds/${findId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

const rowOf = async (findId: string) => {
  const [row] = await db.select().from(finds).where(eq(finds.id, findId))
  return row
}

describe('AC2: PATCH /api/walks/:walkId/finds/:findId edits a find', () => {
  test('a new note gives 200 with the whole walk, the note trimmed and stored', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId, { title: 'Canal loop', walkedOn: '2026-11-21' })
    const find = await insertFind(walk.id, { lat: 51.5, lng: -0.12, note: 'A red door' })

    const response = await updateFind(cookie, walk.id, find.id, { note: '  A blue door  ' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      id: walk.id,
      title: 'Canal loop',
      date: '2026-11-21',
      finds: [{ id: find.id, lat: 51.5, lng: -0.12, note: 'A blue door', photoId: null }],
      route: [],
      link: null,
    })
    expect(await rowOf(find.id)).toMatchObject({ lat: 51.5, lng: -0.12, note: 'A blue door' })
  })

  test('a new position alone gives 200 and keeps the note', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id, { lat: 51.5, lng: -0.12, note: 'A red door' })

    const response = await updateFind(cookie, walk.id, find.id, { lat: -33.9, lng: 151.2 })

    expect(response.status).toBe(200)
    const { finds: listed } = (await response.json()) as Walk
    expect(listed).toEqual([
      { id: find.id, lat: -33.9, lng: 151.2, note: 'A red door', photoId: null },
    ])
    expect(await rowOf(find.id)).toMatchObject({ lat: -33.9, lng: 151.2, note: 'A red door' })
  })

  test('a new position with a new note gives 200 and stores both', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id, { lat: 51.5, lng: -0.12, note: 'A red door' })

    const response = await updateFind(cookie, walk.id, find.id, {
      lat: -33.9,
      lng: 151.2,
      note: 'Moved',
    })

    expect(response.status).toBe(200)
    const { finds: listed } = (await response.json()) as Walk
    expect(listed).toEqual([{ id: find.id, lat: -33.9, lng: 151.2, note: 'Moved', photoId: null }])
    expect(await rowOf(find.id)).toMatchObject({ lat: -33.9, lng: 151.2, note: 'Moved' })
  })

  test('E6: an empty body gives 200 with the walk unchanged', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const before = await (
      await app.request(`/api/walks/${walk.id}`, { headers: { Cookie: cookie } })
    ).json()

    const response = await updateFind(cookie, walk.id, find.id, {})

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(before)
  })

  test.each([
    ['a null note', { note: null }],
    ['an empty note', { note: '' }],
    ['a whitespace-only note', { note: '   ' }],
  ])('D3: %s on a find with no photo gets 400 at note and changes nothing', async (_case, body) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id, { note: 'A red door', photoId: null })

    const response = await updateFind(cookie, walk.id, find.id, { lat: 1, lng: 2, ...body })

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.code).toBe('bad_request')
    expect(error.issues).toEqual([{ path: ['note'], message: NOTE_OR_PHOTO }])
    expect(await rowOf(find.id)).toEqual(find)
  })

  test('E5: clearing the note of a find with a photo gives 200, the photo kept', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const photoId = crypto.randomUUID()
    const find = await insertFind(walk.id, { note: 'A red door', photoId })

    const response = await updateFind(cookie, walk.id, find.id, { note: null })

    expect(response.status).toBe(200)
    const { finds: listed } = (await response.json()) as Walk
    expect(listed).toEqual([{ id: find.id, lat: find.lat, lng: find.lng, note: null, photoId }])
    expect(await rowOf(find.id)).toMatchObject({ note: null, photoId })
  })

  test.each([
    ['only a latitude', { lat: 10 }, ['lng']],
    ['only a longitude', { lng: 10 }, ['lat']],
  ])('E2: %s gets 400 at the missing field and changes nothing', async (_case, body, path) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)

    const response = await updateFind(cookie, walk.id, find.id, body)

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.issues).toEqual([{ path, message: SPOT }])
    expect(await rowOf(find.id)).toEqual(find)
  })
})

describe('D5: PATCH of a find that is not yours gets the same 404 as an unknown one', () => {
  type Target = { walkId: string; findId: string }
  test.each<[string, (own: Target) => Promise<Target>]>([
    ['a malformed walkId', async (own) => ({ ...own, walkId: 'not-a-uuid' })],
    ['a malformed findId', async (own) => ({ ...own, findId: 'not-a-uuid' })],
    [
      'E8: an unknown findId under your walk',
      async (own) => ({ ...own, findId: crypto.randomUUID() }),
    ],
    [
      "AC5: another walk's find under your walk",
      async (own) => {
        const { userId } = await signInAs()
        const other = await insertFind((await insertWalk(userId)).id)
        return { ...own, findId: other.id }
      },
    ],
  ])('%s gets 404 and changes nothing', async (_case, targetOf) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const target = await targetOf({ walkId: walk.id, findId: find.id })
    const before = await db.select().from(finds)

    const response = await updateFind(cookie, target.walkId, target.findId, { note: 'Taken' })

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
    expect(await db.select().from(finds)).toEqual(before)
  })
})

const deleteFind = (cookie: string, walkId: string, findId: string) =>
  app.request(`/api/walks/${walkId}/finds/${findId}`, {
    method: 'DELETE',
    headers: { Cookie: cookie, 'Sec-Fetch-Site': 'same-origin' },
  })

describe('AC3: DELETE /api/walks/:walkId/finds/:findId removes a find', () => {
  test('answers 204 with no body, the row gone and the other finds kept', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id, { note: 'Gone' })
    const kept = await insertFind(walk.id, { note: 'Kept' })

    const response = await deleteFind(cookie, walk.id, find.id)

    expect(response.status).toBe(204)
    expect(await response.text()).toBe('')
    expect(await db.select().from(finds)).toEqual([kept])
  })

  test('E9: a find a link selects is deleted; the link stays and no longer lists it', async () => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const kept = await insertFind(walk.id)
    const link = await insertLink(walk.id, { findIds: [find.id, kept.id] })

    const response = await deleteFind(cookie, walk.id, find.id)

    expect(response.status).toBe(204)
    expect(await db.select().from(links)).toEqual([link])
    expect(await db.select().from(linkFinds)).toEqual([{ linkId: link.id, findId: kept.id }])
  })
})

describe('D5: DELETE of a find that is not yours gets the same 404 as an unknown one', () => {
  type Target = { walkId: string; findId: string }
  test.each<[string, (own: Target) => Promise<Target>]>([
    ['a malformed walkId', async (own) => ({ ...own, walkId: 'not-a-uuid' })],
    ['a malformed findId', async (own) => ({ ...own, findId: 'not-a-uuid' })],
    [
      'E8: an unknown findId under your walk',
      async (own) => ({ ...own, findId: crypto.randomUUID() }),
    ],
    [
      "AC5: another walk's find under your walk",
      async (own) => {
        const { userId } = await signInAs()
        const other = await insertFind((await insertWalk(userId)).id)
        return { ...own, findId: other.id }
      },
    ],
  ])('%s gets 404 and deletes nothing', async (_case, targetOf) => {
    const { userId, cookie } = await signInAs()
    const walk = await insertWalk(userId)
    const find = await insertFind(walk.id)
    const target = await targetOf({ walkId: walk.id, findId: find.id })
    const before = await db.select().from(finds)

    const response = await deleteFind(cookie, target.walkId, target.findId)

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(NOT_FOUND)
    expect(await db.select().from(finds)).toEqual(before)
  })
})
