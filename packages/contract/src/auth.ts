import { z } from 'zod'

// The signed-in user as the SPA sees it. The user's ID stays on the server.
export const Session = z
  .object({
    user: z.object({ email: z.string() }),
  })
  .meta({ id: 'Session' })
export type Session = z.infer<typeof Session>
