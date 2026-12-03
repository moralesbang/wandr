import { SQL } from 'bun'
import path from 'node:path'

const worktree = /\/\.claude\/worktrees\/(?<name>[^/]+)\//.exec(`${process.cwd()}/`)?.groups?.name

if (worktree && process.env.DATABASE_URL) {
  const url = new URL(process.env.DATABASE_URL)
  const base = path.posix.basename(url.pathname)
  const name = `${base}_${worktree}`
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 63)

  const admin = new SQL({ url: Object.assign(new URL(url), { pathname: '/postgres' }).href })
  const exists = async () =>
    (await admin`select 1 from pg_database where datname = ${name}`).length > 0
  if (!(await exists())) {
    try {
      await admin.unsafe(`create database "${name}"`)
    } catch (error) {
      if (!(await exists())) throw error
    }
  }
  await admin.close()

  url.pathname = `/${name}`
  process.env.DATABASE_URL = url.href
}
