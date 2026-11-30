import { sql } from 'drizzle-orm'
import { signInThrottle } from '../auth/sign-in-throttle.ts'
import { db } from '../db/client.ts'

// Every API test starts from empty tables (T-004). The tables are read from the
// database, so one added by a later migration is emptied without touching this.
// Drizzle's migration journal lives in its own schema and is left alone. The
// sign-in limiter's counts and clock go too, though they live in memory (D7).
export const resetDatabase = async () => {
  signInThrottle.reset()
  const tables = await db.execute<{ name: string }>(
    sql`select quote_ident(tablename) as name from pg_tables where schemaname = current_schema()`,
  )
  if (tables.length === 0) return
  const names = tables.map(({ name }) => name).join(', ')
  await db.execute(sql.raw(`truncate table ${names} restart identity cascade`))
}
