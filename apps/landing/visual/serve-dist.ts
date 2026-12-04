import { join } from 'node:path'

const root = join(import.meta.dir, '..', 'dist')

Bun.serve({
  port: Number(process.env.PORT),
  fetch: async (request) => {
    const { pathname } = new URL(request.url)
    const path = join(root, pathname.endsWith('/') ? `${pathname}index.html` : pathname)
    const file = Bun.file(path)
    return path.startsWith(root) && (await file.exists())
      ? new Response(file)
      : new Response('Not found', { status: 404 })
  },
})
