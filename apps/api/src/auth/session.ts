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
  const match = TOKEN.exec(token)
  if (!match) return null
  const [, id, secret] = match as unknown as [string, string, string]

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

  const matches = timingSafeEqual(
    Buffer.from(hashSecret(secret), 'hex'),
    Buffer.from(row.secretHash, 'hex'),
  )
  if (!matches) return null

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
