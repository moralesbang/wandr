import { z } from 'zod'

// Why: SPEC-accounts-sessions D1
export const Credentials = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email.').max(254)),
    password: z.string().min(8, 'Use at least 8 characters.').max(256),
  })
  .meta({ id: 'Credentials' })
export type Credentials = z.infer<typeof Credentials>

// Why: SPEC-accounts-sessions D1
export const Session = z
  .object({
    user: z.object({ email: z.string() }),
  })
  .meta({ id: 'Session' })
export type Session = z.infer<typeof Session>
