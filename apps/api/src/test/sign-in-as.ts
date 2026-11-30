import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'
import { createSession } from '../auth/session.ts'
import { SESSION_COOKIE } from '../auth/cookie.ts'

// Signs a test request in as a new user (AC7). It writes the user and the
// session straight to the database: argon2 is slow on purpose, and only the
// sign-up and sign-in tests need a real hash. The placeholder can never verify.
const NO_PASSWORD = 'unusable'

export const signInAs = async (email = `user-${crypto.randomUUID()}@example.com`) => {
  const [user] = await db
    .insert(users)
    .values({ email: email.toLowerCase(), passwordHash: NO_PASSWORD })
    .returning({ id: users.id })
  const token = await createSession(user!.id)
  return { userId: user!.id, cookie: `${SESSION_COOKIE}=${token}` }
}
