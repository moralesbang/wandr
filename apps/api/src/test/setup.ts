import { beforeEach } from 'bun:test'
import { resetDatabase } from './reset-database.ts'

beforeEach(resetDatabase)
