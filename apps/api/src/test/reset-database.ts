import { sql } from 'drizzle-orm'
import { signInThrottle } from '../auth/sign-in-throttle.ts'
import { db } from '../db/client.ts'

export const resetDatabase = async () => {
  signInThrottle.reset()
  const tables = await db.execute<{ name: string }>(
    sql`select quote_ident(tablename) as name from pg_tables where schemaname = current_schema()`,
  )
  if (tables.length === 0) return
  const names = tables.map(({ name }) => name).join(', ')
  await db.execute(sql.raw(`truncate table ${names} restart identity cascade`))
}
