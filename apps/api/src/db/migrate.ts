import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { db } from './client.ts'

// Why: architecture §12
await migrate(db, { migrationsFolder: new URL('../../drizzle', import.meta.url).pathname })
await db.$client.close()
console.log('Migrations applied')
