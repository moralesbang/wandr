import { expect, test, type Page } from '@playwright/test'
import { signUp } from './support/accounts'

// Sign in, sign up and the journal guard, against the built SPA and the real API: one test per
// acceptance criterion, named after it, and the guard's cases no criterion names.

const signInHeading = (page: Page) => page.getByRole('heading', { name: 'Sign in', level: 1 })

test("AC3: a signed-out visitor goes to Sign in with the path asked for, and a redirect off Wandr's origin is dropped", async ({
  page,
}) => {
  await page.goto('/?ref=mail')

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in?redirect=%2F%3Fref%3Dmail')

  await page.goto('/sign-in?redirect=//evil.example')

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in')
})

test('a signed-in visitor who opens Sign in goes on to the page asked for', async ({ page }) => {
  await signUp(page)
  await page.goto('/sign-in?redirect=%2F%3Fref%3Dmail')

  await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
  await expect(page.getByRole('banner')).toContainText('Wandr')
  await expect(page).toHaveURL('/?ref=mail')
})

test("a session check that fails shows that the page didn't load, not Sign in", async ({
  page,
}) => {
  await page.route('**/api/auth/session', (route) => route.fulfill({ status: 500 }))
  await page.goto('/')

  // The query retries before it gives up.
  await expect(page.getByRole('heading', { name: "This page didn't load." })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page).toHaveURL('/')
})
