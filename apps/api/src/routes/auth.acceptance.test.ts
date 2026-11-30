import { describe, expect, test } from 'bun:test'
import type { Session } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { sessions } from '../db/schema.ts'
import { signInAs } from '../test/sign-in-as.ts'

// The acceptance criteria of moralesbang/wandr#33 and AC8 of
// spec/SPEC-accounts-sessions.md, one describe per criterion.

const DAY_MS = 24 * 60 * 60 * 1000
const UNAUTHORIZED = { error: { code: 'unauthorized', message: 'Sign in to continue.' } }

const getSession = (cookie?: string) =>
  app.request('/api/auth/session', { headers: cookie ? { Cookie: cookie } : {} })

const tokenOf = (cookie: string) => cookie.slice('session='.length)
const sessionIdOf = (cookie: string) => tokenOf(cookie).split('.')[0]!

const setExpiry = (cookie: string, expiresAt: Date) =>
  db
    .update(sessions)
    .set({ expiresAt })
    .where(eq(sessions.id, sessionIdOf(cookie)))

const expiryOf = async (cookie: string) => {
  const [row] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionIdOf(cookie)))
  return row?.expiresAt
}

describe('AC5: a session lasts 30 days, is extended under 15 days left, and 401s once expired or unknown', () => {
  test('a session with 15 days or more left answers with its user and is left untouched', async () => {
    const { cookie } = await signInAs('walker@example.com')
    const expiresAt = new Date(Date.now() + 15 * DAY_MS + 60_000)
    await setExpiry(cookie, expiresAt)

    const response = await getSession(cookie)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ user: { email: 'walker@example.com' } })
    expect(response.headers.get('Set-Cookie')).toBeNull()
    expect(await expiryOf(cookie)).toEqual(expiresAt)
  })

  test('a session with under 15 days left is extended to 30 days and its cookie sent again', async () => {
    const { cookie } = await signInAs('walker@example.com')
    await setExpiry(cookie, new Date(Date.now() + 15 * DAY_MS - 60_000))

    const before = Date.now()
    const response = await getSession(cookie)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ user: { email: 'walker@example.com' } })
    const expiresAt = (await expiryOf(cookie))!.getTime()
    expect(expiresAt).toBeGreaterThanOrEqual(before + 30 * DAY_MS)
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 30 * DAY_MS)
    const setCookie = response.headers.get('Set-Cookie') ?? ''
    expect(setCookie).toStartWith(`session=${tokenOf(cookie)};`)
    expect(setCookie).toContain(`Max-Age=${30 * 24 * 60 * 60}`)
  })

  test('an expired session gets 401 and its row is deleted', async () => {
    const { cookie } = await signInAs()
    await setExpiry(cookie, new Date(Date.now() - 1000))

    const response = await getSession(cookie)

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual(UNAUTHORIZED)
    expect(await expiryOf(cookie)).toBeUndefined()
  })

  test.each([
    ['an unknown session', `session=${'a'.repeat(24)}.${'b'.repeat(24)}`],
    ['a malformed cookie', 'session=not-a-token'],
    ['no cookie', undefined],
  ])('%s gets 401', async (_case, cookie) => {
    await signInAs()

    const response = await getSession(cookie)

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual(UNAUTHORIZED)
  })
})

describe('AC7: a test helper signs requests in as a given user', () => {
  test('each signed-in user gets their own session, by email or by default', async () => {
    const a = await signInAs('a@example.com')
    const b = await signInAs()

    expect(a.userId).not.toBe(b.userId)
    expect(await (await getSession(a.cookie)).json()).toEqual({ user: { email: 'a@example.com' } })
    const bSession = await getSession(b.cookie)
    expect(bSession.status).toBe(200)
    const { user } = (await bSession.json()) as Session
    expect(user.email).not.toBe('a@example.com')
  })
})
