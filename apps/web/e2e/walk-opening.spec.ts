import { expect, test, type Page } from '@playwright/test'
import { signUp } from './support/accounts'
import { createFind, createWalk } from './support/walks'

const askText =
  "Center the map on where you are? Wandr only uses it to move the map, and doesn't save it."
const ask = (page: Page) => page.getByRole('region', { name: 'Center the map' })
const mapCanvas = (page: Page) => page.locator('.maplibregl-canvas')

const HERE = { latitude: 4.711234, longitude: -74.072109 }
const EARLIER_FIND = { lat: 6.244213, lng: -75.581234 }
const WORLD_CENTER = { lat: 20, lng: 0 }

async function startNewWalk(page: Page) {
  await page.goto('/walks/new')
  await page.getByLabel('Title').fill('Afternoon loop')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Afternoon loop', level: 1 })).toBeVisible()
  await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
}

async function findAtMapCenter(page: Page) {
  await mapCanvas(page).click()
  await page.getByLabel('Note').fill('Center')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible()
  const walkId = page.url().split('/').pop()!
  const response = await page.request.get(`/api/walks/${walkId}`)
  const walk: { finds: { note: string | null; lat: number; lng: number }[] } = await response.json()
  return walk.finds.find(({ note }) => note === 'Center')!
}

function expectNear(at: { lat: number; lng: number }, target: { lat: number; lng: number }) {
  expect(Math.abs(at.lat - target.lat)).toBeLessThan(0.001)
  expect(Math.abs(at.lng - target.lng)).toBeLessThan(0.001)
}

function expectNearWorldCenter(at: { lat: number; lng: number }) {
  expect(Math.abs(at.lat - WORLD_CENTER.lat)).toBeLessThan(5)
  expect(Math.abs(at.lng - WORLD_CENTER.lng)).toBeLessThan(5)
}

test.describe('AC1: with earlier walks, a new walk opens on the latest one', () => {
  test('the map is fitted to the latest walk with finds, and nothing is asked', async ({
    page,
  }) => {
    await signUp(page)
    const earlier = await createWalk(page, { title: 'Earlier', date: '2026-11-20' })
    await createFind(page, earlier, { ...EARLIER_FIND, note: 'Bench' })
    await createWalk(page, { title: 'Empty since', date: '2026-11-21' })

    await startNewWalk(page)

    await expect(page.getByText(askText)).toHaveCount(0)
    expectNear(await findAtMapCenter(page), EARLIER_FIND)
  })

  test('opening an existing walk reads it once and never the list', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    const lists: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/walks') lists.push(request.url())
    })

    await page.goto(`/walks/${walkId}`)

    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText(askText)).toHaveCount(0)
    expect(lists).toHaveLength(0)
  })
})

test.describe('AC2/AC3: on the first walk, the map asks for the walker’s position', () => {
  test.use({ geolocation: HERE, reducedMotion: 'reduce' })

  test('the ask has its copy and both answers', async ({ page }) => {
    await signUp(page)

    await startNewWalk(page)

    await expect(ask(page)).toContainText(askText)
    await expect(ask(page).getByRole('button', { name: 'Use my location' })).toBeVisible()
    await expect(ask(page).getByRole('button', { name: 'Not now' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Use my location' })).not.toBeFocused()
  })

  test('Use my location, allowed, centers the map there', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await signUp(page)
    await startNewWalk(page)

    await ask(page).getByRole('button', { name: 'Use my location' }).click()

    await expect(ask(page)).toHaveCount(0)
    expectNear(await findAtMapCenter(page), { lat: HERE.latitude, lng: HERE.longitude })
  })

  test('Not now opens a world view', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await signUp(page)
    await startNewWalk(page)

    await ask(page).getByRole('button', { name: 'Not now' }).click()

    await expect(ask(page)).toHaveCount(0)
    expectNearWorldCenter(await findAtMapCenter(page))
  })

  test('a denied permission opens a world view', async ({ page }) => {
    await signUp(page)
    await startNewWalk(page)

    await ask(page).getByRole('button', { name: 'Use my location' }).click()

    await expect(ask(page)).toHaveCount(0, { timeout: 15_000 })
    expectNearWorldCenter(await findAtMapCenter(page))
  })
})

test.describe('AC4: the position only moves the camera', () => {
  test.use({ geolocation: HERE, reducedMotion: 'reduce' })

  test('it is never sent to the API nor stored in the browser', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await signUp(page)
    await startNewWalk(page)
    const sent: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/'))
        sent.push(`${request.url()} ${request.postData() ?? ''}`)
    })

    await ask(page).getByRole('button', { name: 'Use my location' }).click()
    await expect(ask(page)).toHaveCount(0)
    await page.reload()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })

    const stored = await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state]),
    )
    for (const text of [...sent, stored]) {
      expect(text).not.toContain('4.7112')
      expect(text).not.toContain('74.0721')
    }
    expect(sent.length).toBeGreaterThan(0)
  })
})

test.describe('AC5: camera moves take no time under prefers-reduced-motion', () => {
  test.use({ geolocation: HERE })

  for (const [reducedMotion, arrives] of [
    ['reduce', true],
    ['no-preference', false],
  ] as const) {
    test(`with ${reducedMotion}, a tap right after locating ${arrives ? 'lands there' : 'lands short of it'}`, async ({
      page,
      context,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await context.grantPermissions(['geolocation'])
      await signUp(page)
      await startNewWalk(page)

      await ask(page).getByRole('button', { name: 'Use my location' }).click()
      await expect(ask(page)).toHaveCount(0)
      const at = await findAtMapCenter(page)

      const there =
        Math.abs(at.lat - HERE.latitude) < 0.001 && Math.abs(at.lng - HERE.longitude) < 0.001
      expect(there).toBe(arrives)
    })
  }
})
