import { expect, test, type Page, type Route } from '@playwright/test'
import { signUp } from './support/accounts'
import { navigateInApp } from './support/navigation'
import { createWalk } from './support/walks'

const notFoundHeading = (page: Page) =>
  page.getByRole('heading', { name: "This walk isn't here.", level: 1 })

const countGets = (page: Page, walkId: string) => {
  const gets: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === `/api/walks/${walkId}`) {
      gets.push(request.url())
    }
  })
  return gets
}

async function expectNotFoundPage(page: Page) {
  await expect(notFoundHeading(page)).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveTitle('Walk not found · Wandr')
  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Journal' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(header).not.toContainText('Wandr')
}

test.describe('AC4: a walk that is not there says so', () => {
  const cases: [string, string][] = [
    ['an unknown walk', crypto.randomUUID()],
    ['an ID that is not a UUID', 'not-a-uuid'],
  ]

  for (const [name, walkId] of cases) {
    test(`${name} shows Not found after a single request`, async ({ page }) => {
      await signUp(page)
      const gets = countGets(page, walkId)

      await page.goto(`/walks/${walkId}`)

      await expectNotFoundPage(page)
      expect(gets).toHaveLength(1)

      await page.getByRole('link', { name: 'Back to your journal' }).click()
      await expect(page).toHaveURL('/')
    })
  }

  test("another account's walk shows Not found", async ({ page, context }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await context.clearCookies()
    await signUp(page)
    const gets = countGets(page, walkId)

    await page.goto(`/walks/${walkId}`)

    await expectNotFoundPage(page)
    expect(gets).toHaveLength(1)
  })
})

test.describe('the Walk screen', () => {
  test("a walk of yours shows its title under the journal's header", async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page, { title: 'Laureles at dawn' })

    await page.goto(`/walks/${walkId}`)

    await expect(page.getByRole('heading', { name: 'Laureles at dawn', level: 1 })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page).toHaveTitle('Laureles at dawn · Wandr')
    const header = page.getByRole('banner')
    await expect(header.getByRole('link', { name: 'Journal' })).toBeVisible()
    await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
    await expect(header).not.toContainText('Wandr')
  })

  test('while it loads, skeletons stand in for the screen and say Loading', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    const held: Route[] = []
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
    await page.route(`**/api/walks/${walkId}`, (route) => {
      held.push(route)
    })

    await navigateInApp(page, `/walks/${walkId}`)

    await expect(page.getByText('Loading', { exact: true })).toBeAttached()
    await expect(page.locator('[aria-busy="true"]')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Journal' })).toBeVisible()
    await Promise.all(held.map((route) => route.continue()))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Morning at the park')
  })

  test('the journal keeps the Wandr header', async ({ page }) => {
    await signUp(page)

    await page.goto('/')

    const header = page.getByRole('banner')
    await expect(header).toContainText('Wandr')
    await expect(header.getByRole('link', { name: 'Journal' })).toHaveCount(0)
  })
})

test.describe('AC1: a new walk opens with the day of the walker', () => {
  test.use({ timezoneId: 'America/Bogota' })

  test('the date starts on the local day, even when UTC is already tomorrow', async ({ page }) => {
    await signUp(page)
    await page.clock.setFixedTime(new Date('2026-11-22T03:30:00Z'))

    await page.goto('/walks/new')

    await expect(page.getByRole('heading', { name: 'New walk', level: 1 })).toBeVisible()
    await expect(page).toHaveTitle('New walk · Wandr')
    await expect(page.getByLabel('Date')).toHaveValue('2026-11-21')
  })

  test('an empty title or date says so and sends nothing', async ({ page }) => {
    await signUp(page)
    const posts: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/walks') {
        posts.push(request.url())
      }
    })
    await page.goto('/walks/new')
    await page.getByLabel('Date').fill('')

    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('Give your walk a name.')).toBeVisible()
    await expect(page.getByText('Pick the day of the walk.')).toBeVisible()
    await expect(page.getByLabel('Title')).toBeFocused()
    expect(posts).toHaveLength(0)
  })

  test('saving opens the walk, and Back does not return to the form', async ({ page }) => {
    await signUp(page)
    const posts: string[] = []
    const held: Route[] = []
    await page.route('**/api/walks', (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      posts.push(route.request().url())
      held.push(route)
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
    await navigateInApp(page, '/walks/new')
    await page.getByLabel('Title').fill('  Evening by the river  ')
    await page.getByLabel('Date').fill('2026-11-21')

    await page.getByLabel('Title').press('Enter')
    await page.getByLabel('Title').press('Enter')

    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()
    await expect.poll(() => posts.length).toBe(1)
    await Promise.all(held.map((route) => route.continue()))

    await expect(
      page.getByRole('heading', { name: 'Evening by the river', level: 1 }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/walks\/[0-9a-f-]{36}$/)
    expect(posts).toHaveLength(1)

    await page.goBack()
    await expect(page).toHaveURL('/')
  })

  test('a failed save keeps both fields and Try again saves them', async ({ page }) => {
    await signUp(page)
    let failing = true
    await page.route('**/api/walks', (route) => {
      if (route.request().method() === 'POST' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.goto('/walks/new')
    await page.getByLabel('Title').fill('Hill path')
    await page.getByLabel('Date').fill('2026-11-20')

    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByRole('alert')).toContainText(
      "Couldn't save. Your changes are still here.",
    )
    await expect(page.getByLabel('Title')).toHaveValue('Hill path')
    await expect(page.getByLabel('Date')).toHaveValue('2026-11-20')

    failing = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('heading', { name: 'Hill path', level: 1 })).toBeVisible()
  })
})
