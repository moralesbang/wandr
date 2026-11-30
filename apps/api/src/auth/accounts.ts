import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../db/schema.ts'

const isEmailTaken = (error: unknown) => {
  const cause = (error as { cause?: { errno?: string; constraint?: string } })?.cause
  return cause?.errno === '23505' && cause.constraint === 'users_email_unique'
}

// Creates the account, or returns null when the email already has one. The
// unique constraint decides, so two concurrent sign-ups can't both succeed.
export const createAccount = async (email: string, password: string) => {
  // Bun's defaults: argon2id (spec D4).
  const passwordHash = await Bun.password.hash(password)
  try {
    const [user] = await db
      .insert(users)
      .values({ email, passwordHash })
      .returning({ id: users.id, email: users.email })
    return user!
  } catch (error) {
    if (isEmailTaken(error)) return null
    throw error
  }
}

// An argon2id hash, at Bun's defaults, of a password nobody knows. An unknown
// email is verified against it, so sign-in takes as long as for a wrong
// password and can't tell the two apart by timing (spec D2).
const DUMMY_HASH =
  '$argon2id$v=19$m=65536,t=2,p=1$7BEolcElNE/92GKMzC6c5QC83QRlpVOuc0siDsRdsw0$/wf/sJ3lF4Fi06BjjyWEHHgkvkXvaTUrxuDfmyJGKn4'

// Returns the account whose email and password match, or null. Both failures
// take the same path: verify runs whether or not the email has an account.
export const verifyAccount = async (email: string, password: string) => {
  const [user] = await db
    .select({ id: users.id, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
  const matches = await Bun.password.verify(password, user?.passwordHash ?? DUMMY_HASH)
  return matches && user ? { id: user.id, email: user.email } : null
}
