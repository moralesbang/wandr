import { beforeEach } from 'bun:test'
import { resetDatabase } from './reset-database.ts'

// Preloaded before every test file, so no file can forget to start clean.
beforeEach(resetDatabase)
