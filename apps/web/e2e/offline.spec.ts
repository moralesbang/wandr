import { expect, test } from '@playwright/test'
import { signUp } from './support/accounts'

// Without a connection Wandr says so: a banner while it lasts, and the message where something
// failed, instead of a generic error or a loading mark that never ends.

const OFFLINE = "You're offline."
const OFFLINE_RETRY = "You're offline. Connect and try again."

test('a banner says the visitor is offline while it lasts', async ({ page, context }) => {
  await page.goto('/sign-in')
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible()
  await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0)

  await context.setOffline(true)
  await expect(page.getByRole('status').filter({ hasText: OFFLINE })).toBeVisible()

  await context.setOffline(false)
  await expect(page.getByText(OFFLINE, { exact: true })).toHaveCount(0)
})

test('signing in offline says so in the form', async ({ page, context }) => {
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill('walker@example.com')
  await page.getByLabel('Password').fill('a-long-test-password')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toHaveText(OFFLINE_RETRY)
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})

test("a page that can't load offline says so instead of waiting", async ({ page, context }) => {
  await signUp(page)
  // Not found asks nothing of the API, so the session is still unknown when the link is followed.
  await page.goto('/nowhere')
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Back to the start' }).click()

  await expect(page.getByRole('heading', { name: OFFLINE, level: 1 })).toBeVisible()
  await expect(page.getByText('Connect and try again.', { exact: true })).toBeVisible()

  await context.setOffline(false)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
})

test('signing out offline says so under the header', async ({ page, context }) => {
  await signUp(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(page.getByRole('alert')).toHaveText(OFFLINE_RETRY)
})
