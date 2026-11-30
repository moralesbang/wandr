import { describe, expect, spyOn, test } from 'bun:test'
import type { ErrorBody, Session } from '@wandr/contract'
import { eq } from 'drizzle-orm'
import { app } from '../app.ts'
import { db } from '../db/client.ts'
import { sessions, users } from '../db/schema.ts'
import { signInThrottle } from '../auth/sign-in-throttle.ts'
import { resetDatabase } from '../test/reset-database.ts'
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

const signUp = (body: unknown) =>
  app.request('/api/auth/sign-up', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const PASSWORD = 'correct horse'
const EMAIL_IN_USE = {
  error: {
    code: 'bad_request',
    message: 'Some fields need another look.',
    issues: [{ path: ['email'], message: "There's already an account with this email." }],
  },
}

const sessionCount = async () => (await db.select().from(sessions)).length

describe('AC1: sign-up creates the user, hashes the password with argon2id and starts a session', () => {
  test('a valid email and a password of 8+ characters', async () => {
    const response = await signUp({ email: '  Walker@Example.COM ', password: PASSWORD })

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ user: { email: 'walker@example.com' } })

    const [user] = await db.select().from(users)
    expect(user?.email).toBe('walker@example.com')
    expect(user?.passwordHash).toStartWith('$argon2id$')
    expect(await Bun.password.verify(PASSWORD, user!.passwordHash)).toBe(true)

    const session = await getSession(response.headers.get('Set-Cookie')!.split(';')[0])
    expect(session.status).toBe(200)
  })
})

describe('AC2: sign-up with an email in use, an invalid email or a short password returns 400 and creates nothing', () => {
  test('an email in use, in another letter case', async () => {
    await signInAs('walker@example.com')

    const response = await signUp({ email: 'WALKER@example.com', password: PASSWORD })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual(EMAIL_IN_USE)
    expect(await db.select().from(users)).toHaveLength(1)
    expect(await sessionCount()).toBe(1)
  })

  test('two concurrent sign-ups for one email: one account, and the same body for the other', async () => {
    const responses = await Promise.all([
      signUp({ email: 'walker@example.com', password: PASSWORD }),
      signUp({ email: 'walker@example.com', password: PASSWORD }),
    ])

    expect(responses.map((r) => r.status).toSorted()).toEqual([201, 400])
    const rejected = responses.find((r) => r.status === 400)!
    expect(await rejected.json()).toEqual(EMAIL_IN_USE)
    expect(await db.select().from(users)).toHaveLength(1)
    expect(await sessionCount()).toBe(1)
  })

  test.each([
    [
      'a malformed email',
      { email: 'walker.example.com', password: PASSWORD },
      ['email'],
      'Enter a valid email.',
    ],
    [
      'a password under 8 characters',
      { email: 'walker@example.com', password: 'seven77' },
      ['password'],
      'Use at least 8 characters.',
    ],
  ])('%s', async (_case, body, path, message) => {
    const response = await signUp(body)

    expect(response.status).toBe(400)
    const { error } = (await response.json()) as ErrorBody
    expect(error.code).toBe('bad_request')
    expect(error.issues?.map((issue) => issue.path)).toEqual([path])
    if (message) expect(error.issues?.[0]?.message).toBe(message)
    expect(await db.select().from(users)).toHaveLength(0)
    expect(await sessionCount()).toBe(0)
  })
})

describe('AC4: the cookie carries id.secret, httpOnly, Secure and SameSite=Lax; only the secret’s SHA-256 is stored', () => {
  test('the cookie set by sign-up and the session row it names', async () => {
    const response = await signUp({ email: 'walker@example.com', password: PASSWORD })

    const [pair, ...attributes] = response.headers
      .get('Set-Cookie')!
      .split(';')
      .map((p) => p.trim())
    expect(attributes.toSorted()).toEqual(
      ['HttpOnly', 'Max-Age=2592000', 'Path=/', 'SameSite=Lax', 'Secure'].toSorted(),
    )
    const [name, token] = pair!.split('=') as [string, string]
    expect(name).toBe('session')
    const [id, secret] = token.split('.') as [string, string]

    const [row] = await db.select().from(sessions).where(eq(sessions.id, id))
    expect(row?.secretHash).toBe(new Bun.CryptoHasher('sha256').update(secret).digest('hex'))
    expect(JSON.stringify(row)).not.toContain(secret)
  })
})

const signIn = (body: unknown, cookie?: string) =>
  app.request('/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body),
  })

const cookieOf = (response: Response) => response.headers.get('Set-Cookie')?.split(';')[0]

describe('AC3: sign-in with a matching email and password starts a session; a wrong one gets the same 400 either way', () => {
  test('a matching email in another letter case and its password', async () => {
    await signUp({ email: 'walker@example.com', password: PASSWORD })

    const response = await signIn({ email: 'Walker@EXAMPLE.com', password: PASSWORD })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ user: { email: 'walker@example.com' } })
    const session = await getSession(cookieOf(response))
    expect(await session.json()).toEqual({ user: { email: 'walker@example.com' } })
  })

  test('a new session replaces the cookie already sent', async () => {
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    const { cookie: earlier } = await signInAs('someone@example.com')

    const response = await signIn({ email: 'walker@example.com', password: PASSWORD }, earlier)

    expect(response.status).toBe(200)
    const cookie = cookieOf(response)!
    expect(cookie).toStartWith('session=')
    expect(cookie).not.toBe(earlier)
    expect(await (await getSession(cookie)).json()).toEqual({
      user: { email: 'walker@example.com' },
    })
  })

  test('a wrong password and an unknown email get byte-identical 400 bodies and no cookie', async () => {
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    const sessionsBefore = await sessionCount()

    const wrongPassword = await signIn({ email: 'walker@example.com', password: 'wrong horse' })
    const unknownEmail = await signIn({ email: 'nobody@example.com', password: PASSWORD })

    expect(wrongPassword.status).toBe(400)
    expect(unknownEmail.status).toBe(400)
    const body = await wrongPassword.text()
    expect(await unknownEmail.text()).toBe(body)
    expect(JSON.parse(body)).toEqual({
      error: {
        code: 'bad_request',
        message: 'Some fields need another look.',
        issues: [{ path: [], message: "That email and password don't match." }],
      },
    })
    expect(wrongPassword.headers.get('Set-Cookie')).toBeNull()
    expect(unknownEmail.headers.get('Set-Cookie')).toBeNull()
    expect(await sessionCount()).toBe(sessionsBefore)
  })

  test('an unknown email still runs Bun.password.verify, against the dummy hash', async () => {
    const verify = spyOn(Bun.password, 'verify')
    try {
      const response = await signIn({ email: 'nobody@example.com', password: PASSWORD })

      expect(response.status).toBe(400)
      expect(verify).toHaveBeenCalledTimes(1)
      expect(verify.mock.calls[0]![1]).toStartWith('$argon2id$')
    } finally {
      verify.mockRestore()
    }
  })
})

// No body, so no Content-Type: csrf() then wants the browser's same-origin
// Sec-Fetch-Site, as the SPA's fetch sends it.
const signOut = (cookie?: string, secFetchSite = 'same-origin') =>
  app.request('/api/auth/sign-out', {
    method: 'POST',
    headers: { 'Sec-Fetch-Site': secFetchSite, ...(cookie && { Cookie: cookie }) },
  })

const expectClearedCookie = (response: Response) => {
  const setCookie = response.headers.get('Set-Cookie') ?? ''
  expect(setCookie).toStartWith('session=;')
  expect(setCookie).toContain('Max-Age=0')
  expect(setCookie).toContain('Path=/')
}

describe('AC6: sign-out deletes the session and clears the cookie; the cookie then gets 401', () => {
  test('a valid session', async () => {
    const { cookie } = await signInAs()

    const response = await signOut(cookie)

    expect(response.status).toBe(204)
    expect(await response.text()).toBe('')
    expectClearedCookie(response)
    expect(await expiryOf(cookie)).toBeUndefined()
    expect((await getSession(cookie)).status).toBe(401)
  })

  test('only the signed-out session is deleted', async () => {
    const { cookie } = await signInAs()
    const other = await signInAs()

    await signOut(cookie)

    expect((await getSession(other.cookie)).status).toBe(200)
  })

  test('a cross-site sign-out is refused by csrf() and the session lives on', async () => {
    const { cookie } = await signInAs()

    const response = await signOut(cookie, 'cross-site')

    expect(response.status).toBe(403)
    expect((await getSession(cookie)).status).toBe(200)
  })

  test('the right session ID with a wrong secret answers 204 and deletes nothing', async () => {
    const { cookie } = await signInAs()
    const forged = `session=${sessionIdOf(cookie)}.${'b'.repeat(24)}`

    const response = await signOut(forged)

    expect(response.status).toBe(204)
    expectClearedCookie(response)
    expect((await getSession(cookie)).status).toBe(200)
  })

  test('an expired session answers 204, clears the cookie and its row is gone', async () => {
    const { cookie } = await signInAs()
    await setExpiry(cookie, new Date(Date.now() - 1000))

    const response = await signOut(cookie)

    expect(response.status).toBe(204)
    expectClearedCookie(response)
    expect(await expiryOf(cookie)).toBeUndefined()
  })

  test.each([
    ['an unknown session', `session=${'a'.repeat(24)}.${'b'.repeat(24)}`],
    ['a malformed cookie', 'session=not-a-token'],
    ['no cookie', undefined],
  ])('%s still answers 204 and clears the cookie', async (_case, cookie) => {
    const response = await signOut(cookie)

    expect(response.status).toBe(204)
    expectClearedCookie(response)
  })
})

const MINUTE_MS = 60 * 1000
const TOO_MANY = {
  error: { code: 'too_many_requests', message: 'Too many attempts. Try again in a few minutes.' },
}

// Moves the limiter's clock without waiting (spec D6).
const fakeClock = () => {
  const clock = { now: Date.now() }
  signInThrottle.reset(() => clock.now)
  return clock
}

const failSignIn = async (email: string, times: number) => {
  for (let i = 0; i < times; i++) {
    expect((await signIn({ email, password: 'wrong horse' })).status).toBe(400)
  }
}

describe('AC8: after 5 failed sign-ins for an email within 15 minutes, its sign-ins get 429 until the window ends', () => {
  test('the sixth sign-in, with the right password, gets 429 and Retry-After in seconds', async () => {
    fakeClock()
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    await failSignIn('walker@example.com', 5)

    const response = await signIn({ email: 'walker@example.com', password: PASSWORD })

    expect(response.status).toBe(429)
    expect(await response.json()).toEqual(TOO_MANY)
    expect(response.headers.get('Retry-After')).toBe(String(15 * 60))
    expect(response.headers.get('Set-Cookie')).toBeNull()
  })

  test('an unknown email is throttled alike, whatever its letter case', async () => {
    await failSignIn('Nobody@Example.com', 5)

    const response = await signIn({ email: 'nobody@example.com', password: PASSWORD })

    expect(response.status).toBe(429)
    expect(await response.json()).toEqual(TOO_MANY)
  })

  test('another email is not throttled', async () => {
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    await failSignIn('nobody@example.com', 5)

    const response = await signIn({ email: 'walker@example.com', password: PASSWORD })

    expect(response.status).toBe(200)
  })

  test('the window starts at the first failure, and sign-in works again once it ends', async () => {
    const clock = fakeClock()
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    await failSignIn('walker@example.com', 1)
    clock.now += 10 * MINUTE_MS
    await failSignIn('walker@example.com', 4)
    expect((await signIn({ email: 'walker@example.com', password: PASSWORD })).status).toBe(429)

    clock.now += 5 * MINUTE_MS
    const response = await signIn({ email: 'walker@example.com', password: PASSWORD })

    expect(response.status).toBe(200)
  })

  test('429 responses count Retry-After down and don’t extend the window', async () => {
    const clock = fakeClock()
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    await failSignIn('walker@example.com', 5)

    clock.now += 10 * MINUTE_MS
    const throttled = await signIn({ email: 'walker@example.com', password: 'wrong horse' })
    expect(throttled.status).toBe(429)
    expect(throttled.headers.get('Retry-After')).toBe(String(5 * 60))

    clock.now += 5 * MINUTE_MS
    expect((await signIn({ email: 'walker@example.com', password: PASSWORD })).status).toBe(200)
  })

  test('a successful sign-in before the fifth failure clears the count', async () => {
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    await failSignIn('walker@example.com', 4)
    expect((await signIn({ email: 'walker@example.com', password: PASSWORD })).status).toBe(200)
    await failSignIn('walker@example.com', 4)

    const response = await signIn({ email: 'walker@example.com', password: PASSWORD })

    expect(response.status).toBe(200)
  })

  test('resetDatabase() resets the limiter too, so no test inherits failures', async () => {
    await failSignIn('walker@example.com', 5)

    await resetDatabase()
    await signUp({ email: 'walker@example.com', password: PASSWORD })
    const response = await signIn({ email: 'walker@example.com', password: PASSWORD })

    expect(response.status).toBe(200)
  })
})
