import { timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, users } from '../db/schema.ts'

// Sessions as docs/05-architecture.md §9 and the spec's D3 describe them: the
// token is `id.secret`, the row is found by ID and holds only the secret's
// SHA-256, so a leaked table can't be replayed.

const DAY_MS = 24 * 60 * 60 * 1000
export const SESSION_LIFETIME_MS = 30 * DAY_MS
const EXTEND_BELOW_MS = 15 * DAY_MS

// Lowercase base32 without the look-alikes l, o, 0 and 1. 24 characters of 5
// bits each are 120 bits of randomness.
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
const PART_LENGTH = 24
const TOKEN = new RegExp(`^([${ALPHABET}]{${PART_LENGTH}})\\.([${ALPHABET}]{${PART_LENGTH}})$`)

const randomPart = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(PART_LENGTH))
  // The top 5 bits of each byte index the 32-letter alphabet without bias.
  return Array.from(bytes, (byte) => ALPHABET[byte >> 3]).join('')
}

const hashSecret = (secret: string) => new Bun.CryptoHasher('sha256').update(secret).digest('hex')

const parseToken = (token: string) => {
  const match = TOKEN.exec(token)
  return match ? { id: match[1]!, secret: match[2]! } : null
}

// Compares the decoded hashes in constant time (AC4).
const secretMatches = (secret: string, secretHash: string) =>
  timingSafeEqual(Buffer.from(hashSecret(secret), 'hex'), Buffer.from(secretHash, 'hex'))

export type ValidSession = {
  user: { id: string; email: string }
  /** Whether this validation pushed the expiry out, so the cookie must be sent again. */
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

// Deletes the session the token names when its secret matches, expired or not,
// so an ID alone can't sign anyone out. Anything else is a no-op: signing out
// never fails (spec D4).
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
