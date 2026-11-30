import { sql } from 'drizzle-orm'
import { db } from '../db/client.ts'

// Every API test starts from empty tables (T-004). The tables are read from the
// database, so one added by a later migration is emptied without touching this.
// Drizzle's migration journal lives in its own schema and is left alone.
export const resetDatabase = async () => {
  const tables = await db.execute<{ name: string }>(
    sql`select quote_ident(tablename) as name from pg_tables where schemaname = current_schema()`,
  )
  if (tables.length === 0) return
  const names = tables.map(({ name }) => name).join(', ')
  await db.execute(sql.raw(`truncate table ${names} restart identity cascade`))
}
