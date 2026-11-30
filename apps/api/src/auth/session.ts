import { timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, users } from '../db/schema.ts'

const DAY_MS = 24 * 60 * 60 * 1000
export const SESSION_LIFETIME_MS = 30 * DAY_MS
const EXTEND_BELOW_MS = 15 * DAY_MS

// Why: SPEC-accounts-sessions D3
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
const PART_LENGTH = 24
const TOKEN = new RegExp(`^([${ALPHABET}]{${PART_LENGTH}})\\.([${ALPHABET}]{${PART_LENGTH}})$`)

const randomPart = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(PART_LENGTH))
  return Array.from(bytes, (byte) => ALPHABET[byte >> 3]).join('')
}

// Why: architecture §9, SPEC-accounts-sessions D3
const hashSecret = (secret: string) => new Bun.CryptoHasher('sha256').update(secret).digest('hex')

const parseToken = (token: string) => {
  const match = TOKEN.exec(token)
  return match ? { id: match[1]!, secret: match[2]! } : null
}

// Why: SPEC-accounts-sessions D3
const secretMatches = (secret: string, secretHash: string) =>
  timingSafeEqual(Buffer.from(hashSecret(secret), 'hex'), Buffer.from(secretHash, 'hex'))

export type ValidSession = {
  user: { id: string; email: string }
  // Why: SPEC-accounts-sessions D3
  extended: boolean
}

export const createSession = async (userId: string): Promise<string> => {
  const id = randomPart()
  const secret = randomPart()
  await db.insert(sessions).values({
    id,
    secretHash: hashSecret(secret),
    userId,
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
  })
  return `${id}.${secret}`
}

export const validateSession = async (token: string): Promise<ValidSession | null> => {
  const parsed = parseToken(token)
  if (!parsed) return null
  const { id, secret } = parsed

  const [row] = await db
    .select({
      secretHash: sessions.secretHash,
      expiresAt: sessions.expiresAt,
      user: { id: users.id, email: users.email },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, id))
  if (!row) return null

  if (!secretMatches(secret, row.secretHash)) return null

  const now = Date.now()
  if (row.expiresAt.getTime() <= now) {
    await db.delete(sessions).where(eq(sessions.id, id))
    return null
  }

  if (row.expiresAt.getTime() - now >= EXTEND_BELOW_MS) {
    return { user: row.user, extended: false }
  }

  await db
    .update(sessions)
    .set({ expiresAt: new Date(now + SESSION_LIFETIME_MS) })
    .where(eq(sessions.id, id))
  return { user: row.user, extended: true }
}

// Why: SPEC-accounts-sessions D4, DEC-API-004
export const deleteSession = async (token: string) => {
  const parsed = parseToken(token)
  if (!parsed) return
  const [row] = await db
    .select({ secretHash: sessions.secretHash })
    .from(sessions)
    .where(eq(sessions.id, parsed.id))
  if (row && secretMatches(parsed.secret, row.secretHash)) {
    await db.delete(sessions).where(eq(sessions.id, parsed.id))
  }
}
