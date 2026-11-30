import { defineConfig } from 'drizzle-kit'

// Why: API-015
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  casing: 'snake_case',
})
