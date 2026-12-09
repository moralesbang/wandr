import { OpenAPIHono } from '@hono/zod-openapi'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { env } from './env.ts'
import { cacheControl } from './http/cache-control.ts'
import { notFound, onError, validationHook } from './http/errors.ts'
import { requestLogger } from './http/request-logger.ts'
import { mountSpa } from './http/spa.ts'
import { auth } from './routes/auth.ts'
import { finds } from './routes/finds.ts'
import { health } from './routes/health.ts'
import { links } from './routes/links.ts'
import { photos } from './routes/photos.ts'
import { route } from './routes/route.ts'
import { walks } from './routes/walks.ts'

export const app = new OpenAPIHono({ defaultHook: validationHook })

app.use(requestLogger())
app.use(cacheControl())
app.use('/api/*', csrf())

app.openAPIRegistry.registerComponent('securitySchemes', 'session', {
  type: 'apiKey',
  in: 'cookie',
  name: 'session',
})

app.route('/', health)
app.route('/', auth)
app.route('/', walks)
app.route('/', finds)
app.route('/', photos)
app.route('/', route)
app.route('/', links)

app.all('/api/*', () => {
  throw new HTTPException(404)
})

if (env.WEB_DIST) mountSpa(app, env.WEB_DIST)

app.notFound(notFound)
app.onError(onError)
