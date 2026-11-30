import { describe, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, users } from '../db/schema.ts'
import { createSession, validateSession } from './session.ts'

// Only what the acceptance tests can't reach easily (T-009): the token's shape
// and how it's stored, and secrets that must not match. Expiry and extension
// are covered through GET /api/auth/session.

const BASE32_24 = /^[abcdefghijkmnpqrstuvwxyz23456789]{24}$/

// The same email in every test: it only inserts if each test starts from empty
// tables, which proves the preload's resetDatabase runs.
const insertUser = async () => {
  const [user] = await db
    .insert(users)
    .values({ email: 'walker@example.com', passwordHash: 'not-a-real-hash' })
    .returning()
  return user!
}

const sha256Hex = (value: string) => new Bun.CryptoHasher('sha256').update(value).digest('hex')

describe('createSession', () => {
  test('returns id.secret in lowercase base32 and stores only the secret’s SHA-256', async () => {
    const user = await insertUser()

    const token = await createSession(user.id)

    const [id, secret, ...rest] = token.split('.')
    expect(rest).toEqual([])
    expect(id).toMatch(BASE32_24)
    expect(secret).toMatch(BASE32_24)

    const [row] = await db.select().from(sessions).where(eq(sessions.id, id!))
    expect(row?.userId).toBe(user.id)
    expect(row?.secretHash).toBe(sha256Hex(secret!))
    expect(JSON.stringify(row)).not.toContain(secret!)
  })
})

describe('validateSession', () => {
  test('returns the user for the token it was created with', async () => {
    const user = await insertUser()
    const token = await createSession(user.id)

    const result = await validateSession(token)

    expect(result?.user).toEqual({ id: user.id, email: 'walker@example.com' })
    expect(result?.extended).toBe(false)
  })

  test.each([
    ['a wrong secret of the right length', (id: string) => `${id}.${'a'.repeat(24)}`],
    ['no secret', (id: string) => id],
    ['an empty token', () => ''],
    ['an extra part', (id: string, secret: string) => `${id}.${secret}.${secret}`],
  ])('returns nothing for %s', async (_case, tamper) => {
    const user = await insertUser()
    const [id, secret] = (await createSession(user.id)).split('.') as [string, string]

    expect(await validateSession(tamper(id, secret))).toBeNull()
  })
})
