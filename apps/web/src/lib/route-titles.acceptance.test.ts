// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'

const webRoot = join(import.meta.dirname, '..', '..')
const tsc = join(webRoot, 'node_modules', '.bin', 'tsc')

const UNTITLED = `import { createRootRouteWithContext, createRoute } from '@tanstack/react-router'
export const rootRoute = createRootRouteWithContext<{ name: string }>()({})
export const pageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/page' })
`

const TITLED = `import { createRootRouteWithContext, createRoute } from '@tanstack/react-router'
export const rootRoute = createRootRouteWithContext<{ name: string }>()({ staticData: { title: 'Root' } })
export const pageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/page', staticData: { title: 'Page' } })
`

const folders: string[] = []

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

// Why: WEB-012, DEC-WEB-019
function errorLines(source: string): number[] {
  const folder = mkdtempSync(join(webRoot, '.typecheck-fixture-'))
  folders.push(folder)
  writeFileSync(join(folder, 'router.ts'), source)
  writeFileSync(
    join(folder, 'check.json'),
    JSON.stringify({ extends: '../tsconfig.json', include: ['../src', './router.ts'] }),
  )
  const result = spawnSync(tsc, ['-p', join(folder, 'check.json'), '--pretty', 'false'], {
    encoding: 'utf8',
  })
  const output = `${result.stdout}${result.stderr}`
  return [...output.matchAll(/router\.ts\((\d+),\d+\): error/g)].map((m) => Number(m[1]))
}

describe('a route without a title', () => {
  test('is a type error for the root route and a page route, and a title is all it takes to pass', () => {
    // Why: DEC-WEB-019
    expect({ untitled: errorLines(UNTITLED), titled: errorLines(TITLED) }).toEqual({
      untitled: [2, 3],
      titled: [],
    })
  })
})
