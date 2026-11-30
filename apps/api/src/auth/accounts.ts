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
