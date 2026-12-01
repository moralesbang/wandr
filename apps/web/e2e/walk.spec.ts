import { expect, test, type Page } from '@playwright/test'
import { signUp } from './support/accounts'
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
    const held = Promise.withResolvers<void>()
    await page.route(`**/api/walks/${walkId}`, async (route) => {
      await held.promise
      await route.continue()
    })

    await page.goto(`/walks/${walkId}`)

    await expect(page.getByText('Loading', { exact: true })).toBeAttached()
    await expect(page.locator('[aria-busy="true"]')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Journal' })).toBeVisible()
    held.resolve()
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
