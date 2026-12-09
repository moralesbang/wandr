import { beforeEach, describe, expect, test } from 'bun:test'
import { app } from '../app.ts'
import { insertFind, insertLink, insertRoute, insertWalk } from '../test/journal-fixtures.ts'
import { plainPng, upload } from '../test/photo-fixtures.ts'
import { signInAs } from '../test/sign-in-as.ts'

const UNAUTHORIZED = { error: { code: 'unauthorized', message: 'Sign in to continue.' } }

type Owned = { walkId: string; findId: string; photoId: string }

type Fixture = {
  params?: (owned: Owned) => Record<string, string>
  body?: unknown
  photo?: Record<string, string>
}

const FIXTURES: Record<string, Fixture> = {
  'GET /api/auth/session': {},
  'GET /api/walks': {},
  'POST /api/walks': { body: { title: 'Canal loop', date: '2026-11-21' } },
  'GET /api/walks/{walkId}': { params: ({ walkId }) => ({ walkId }) },
  'PATCH /api/walks/{walkId}': {
    params: ({ walkId }) => ({ walkId }),
    body: { title: 'Taken over', date: '2026-11-30' },
  },
  'DELETE /api/walks/{walkId}': { params: ({ walkId }) => ({ walkId }) },
  'POST /api/walks/{walkId}/finds': {
    params: ({ walkId }) => ({ walkId }),
    body: { lat: 51.5, lng: -0.1, note: 'Slipped in' },
  },
  'POST /api/walks/{walkId}/finds/photo': {
    params: ({ walkId }) => ({ walkId }),
    photo: { lat: '51.5', lng: '-0.1' },
  },
  'PATCH /api/walks/{walkId}/finds/{findId}': {
    params: ({ walkId, findId }) => ({ walkId, findId }),
    body: { lat: 10, lng: 10, note: 'Taken over' },
  },
  'DELETE /api/walks/{walkId}/finds/{findId}': {
    params: ({ walkId, findId }) => ({ walkId, findId }),
  },
  'PUT /api/walks/{walkId}/finds/{findId}/photo': {
    params: ({ walkId, findId }) => ({ walkId, findId }),
    photo: {},
  },
  'DELETE /api/walks/{walkId}/finds/{findId}/photo': {
    params: ({ walkId, findId }) => ({ walkId, findId }),
  },
  'GET /api/photos/{photoId}': { params: ({ photoId }) => ({ photoId }) },
  'PUT /api/walks/{walkId}/route': {
    params: ({ walkId }) => ({ walkId }),
    body: [
      { lat: 10, lng: 10 },
      { id: crypto.randomUUID(), lat: 20, lng: 20 },
    ],
  },
  'POST /api/walks/{walkId}/share-preview': {
    params: ({ walkId }) => ({ walkId }),
    body: { findIds: [crypto.randomUUID()], stretch: null },
  },
}

type Operation = { security?: Record<string, unknown>[] }

const { paths }: { paths: Record<string, Record<string, Operation>> } = await Bun.file(
  new URL('../../openapi.json', import.meta.url),
).json()

const sessionOperations = Object.entries(paths).flatMap(([path, item]) =>
  Object.entries(item)
    .filter(([, operation]) => operation.security?.some((scheme) => 'session' in scheme))
    .map(([method]) => `${method.toUpperCase()} ${path}`),
)

const fixtureOf = (operation: string) => {
  const fixture = FIXTURES[operation]
  if (!fixture) throw new Error(`${operation} has no fixture in journal.acceptance.test.ts`)
  return fixture
}

const toUrl = (path: string, params: Record<string, string> = {}) =>
  path.replace(/\{(\w+)\}/g, (_, name: string) => params[name] ?? `missing-${name}`)

const send = async (operation: string, params?: Record<string, string>, cookie?: string) => {
  const [method, path] = operation.split(' ') as [string, string]
  const { body, photo } = fixtureOf(operation)
  const form = photo && upload(await plainPng())
  if (form && photo) {
    for (const [key, value] of Object.entries(photo)) form.set(key, value)
  }
  return app.request(toUrl(path, params), {
    method,
    headers: {
      'Sec-Fetch-Site': 'same-origin',
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(cookie && { Cookie: cookie }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
    ...(form && { body: form }),
  })
}

test('every journal route has a fixture', () => {
  expect(sessionOperations.length).toBeGreaterThan(1)
  for (const operation of sessionOperations) fixtureOf(operation)
})

describe('#36 AC4: every journal route answers 401 without a session', () => {
  test.each(sessionOperations)('%s', async (operation) => {
    const response = await send(operation, {
      walkId: crypto.randomUUID(),
      findId: crypto.randomUUID(),
      photoId: crypto.randomUUID(),
    })

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual(UNAUTHORIZED)
  })
})

describe("#36 AC5: account B gets the same 404 as an unknown ID for account A's walk", () => {
  const withParams = sessionOperations.filter((operation) => fixtureOf(operation).params)
  let a: { cookie: string; owned: Owned }
  let b: { cookie: string }

  beforeEach(async () => {
    const accountA = await signInAs('a@example.com')
    const walk = await insertWalk(accountA.userId)
    const photoId = crypto.randomUUID()
    const find = await insertFind(walk.id, { photoId })
    const [start] = await insertRoute(walk.id, [{ lat: 51.5, lng: -0.1 }])
    await insertLink(walk.id, { startPointId: start!.id, findIds: [find.id] })
    a = { cookie: accountA.cookie, owned: { walkId: walk.id, findId: find.id, photoId } }
    b = await signInAs('b@example.com')
  })

  test.each(withParams)('%s', async (operation) => {
    const params = fixtureOf(operation).params!
    const readA = () => send('GET /api/walks/{walkId}', { walkId: a.owned.walkId }, a.cookie)
    const before = await (await readA()).json()
    const unknown = await send(
      operation,
      params({
        walkId: crypto.randomUUID(),
        findId: crypto.randomUUID(),
        photoId: crypto.randomUUID(),
      }),
      b.cookie,
    )

    const response = await send(operation, params(a.owned), b.cookie)

    expect(unknown.status).toBe(404)
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual(await unknown.json())
    expect(await (await readA()).json()).toEqual(before)
  })
})
