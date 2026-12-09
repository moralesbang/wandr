import { afterEach, expect, test, vi } from 'vitest'
import { newRoutePointId } from './route-point-id.effects'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

afterEach(() => vi.unstubAllGlobals())

test('builds a v4 UUID from getRandomValues when randomUUID is missing', () => {
  vi.stubGlobal('crypto', { getRandomValues: (bytes: Uint8Array) => bytes.fill(255) })
  expect(newRoutePointId()).toMatch(uuid)
})

test('uses randomUUID where it exists', () => {
  vi.stubGlobal('crypto', { randomUUID: () => 'fixed' })
  expect(newRoutePointId()).toBe('fixed')
})
