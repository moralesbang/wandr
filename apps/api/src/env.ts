import { z } from 'zod'

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  // The SPA's built files. Unset in development, where Vite serves them.
  WEB_DIST: z.string().min(1).optional(),
  // A certificate and its key, for serving HTTPS directly. Only the end-to-end tests set them,
  // so WebKit on Linux keeps the Secure session cookie; in production Railway terminates TLS.
  TLS_CERT_FILE: z.string().min(1).optional(),
  TLS_KEY_FILE: z.string().min(1).optional(),
})

const parsed = Env.safeParse(process.env)

if (!parsed.success) {
  // The messages name the variables, never their values.
  console.error(`Invalid environment:\n${z.prettifyError(parsed.error)}`)
  process.exit(1)
}

export const env = parsed.data
