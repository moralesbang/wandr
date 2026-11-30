import { beforeEach } from 'bun:test'
import { resetDatabase } from './reset-database.ts'

// Why: T-004
beforeEach(resetDatabase)
