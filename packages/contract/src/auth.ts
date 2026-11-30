import { z } from 'zod'

// What sign-up and sign-in take. The email is trimmed and lowercased before
// it's checked, so letter case never makes a second account. The password's
// upper bound keeps argon2 from hashing arbitrarily large input.
export const Credentials = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email.').max(254)),
    password: z.string().min(8, 'Use at least 8 characters.').max(256),
  })
  .meta({ id: 'Credentials' })
export type Credentials = z.infer<typeof Credentials>

// The signed-in user as the SPA sees it. The user's ID stays on the server.
export const Session = z
  .object({
    user: z.object({ email: z.string() }),
  })
  .meta({ id: 'Session' })
export type Session = z.infer<typeof Session>
