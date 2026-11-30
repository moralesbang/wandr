import { expect, test, type Page } from '@playwright/test'
import { signUp } from './support/accounts'

// Sign in, sign up and the journal guard, against the built SPA and the real API: one test per
// acceptance criterion, named after it, and the guard's cases no criterion names.

const signInHeading = (page: Page) => page.getByRole('heading', { name: 'Sign in', level: 1 })

const signIn = async (page: Page, email: string, password: string) => {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const journalHeading = (page: Page) => page.getByRole('heading', { name: 'Journal', level: 1 })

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

test('AC2: a matching email and password open the journal, or the page asked for; a wrong one says so and keeps the email', async ({
  page,
  context,
}) => {
  const email = await signUp(page)
  await context.clearCookies()

  await page.goto('/sign-in')
  await signIn(page, email, 'not-the-password')

  await expect(page.getByRole('alert')).toHaveText("That email and password don't match.")
  await expect(page.getByLabel('Email')).toHaveValue(email)
  await expect(page).toHaveURL('/sign-in')

  await page.getByLabel('Password').fill('a-long-test-password')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/')

  await context.clearCookies()
  await page.goto('/sign-in?redirect=%2F%3Fref%3Dmail')
  await signIn(page, email, 'a-long-test-password')

  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/?ref=mail')
})

test("AC3: a signed-out visitor goes to Sign in and comes back to the path asked for; a redirect off Wandr's origin lands on the journal", async ({
  page,
  context,
}) => {
  const email = await signUp(page)
  await context.clearCookies()

  await page.goto('/?ref=mail')

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in?redirect=%2F%3Fref%3Dmail')

  await signIn(page, email, 'a-long-test-password')

  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/?ref=mail')

  for (const offOrigin of ['//evil.example', 'https://evil.example']) {
    await context.clearCookies()
    // A fresh page load starts an empty cache, so the guard asks the API again.
    await page.goto(`/sign-in?redirect=${offOrigin}`)

    await expect(signInHeading(page)).toBeVisible()
    await expect(page).toHaveURL('/sign-in')

    await signIn(page, email, 'a-long-test-password')

    await expect(journalHeading(page)).toBeVisible()
    await expect(page).toHaveURL('/')
  }
})

const signUpHeading = (page: Page) => page.getByRole('heading', { name: 'Sign up', level: 1 })

const fillSignUp = async (page: Page, email: string, password: string) => {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign up' }).click()
}

test('AC1: valid data opens the journal; an email in use or a short password says so under its field and keeps the email', async ({
  page,
  context,
}) => {
  const email = `walker-${crypto.randomUUID()}@example.com`

  await page.goto('/sign-up')
  await fillSignUp(page, email, 'a-long-test-password')

  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/')

  await context.clearCookies()
  await page.goto('/sign-up')
  await fillSignUp(page, email, 'a-long-test-password')

  const emailField = page.getByRole('group').filter({ has: page.getByLabel('Email') })
  await expect(emailField).toContainText("There's already an account with this email.")
  await expect(page.getByLabel('Email')).toHaveValue(email)
  await expect(page).toHaveURL('/sign-up')

  const fresh = `walker-${crypto.randomUUID()}@example.com`
  await fillSignUp(page, fresh, 'seven77')

  const passwordField = page.getByRole('group').filter({ has: page.getByLabel('Password') })
  await expect(passwordField).toContainText('Use at least 8 characters.')
  await expect(page.getByLabel('Email')).toHaveValue(fresh)
})

test("AC5: each screen's link opens the other, without carrying redirect", async ({ page }) => {
  await page.goto('/sign-in?redirect=%2F%3Fref%3Dmail')
  await expect(page.getByText('No account yet?')).toBeVisible()
  await page.getByRole('link', { name: 'Sign up' }).click()

  await expect(signUpHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-up')

  await expect(page.getByText('Have an account?')).toBeVisible()
  await page.getByRole('link', { name: 'Sign in' }).click()

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in')
})

test('D9: a malformed email says "Enter a valid email." under Email', async ({ page }) => {
  await page.goto('/sign-up')
  await fillSignUp(page, 'walker.example.com', 'a-long-test-password')

  const emailField = page.getByRole('group').filter({ has: page.getByLabel('Email') })
  await expect(emailField).toContainText('Enter a valid email.')
})

test('a signed-in visitor who opens Sign up goes to the journal', async ({ page }) => {
  await signUp(page)
  await page.goto('/sign-up')

  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('AC4: the journal offers Sign out, which ends the session and opens Sign in', async ({
  page,
}) => {
  await signUp(page)
  await page.goto('/')
  await expect(journalHeading(page)).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in')

  await page.goto('/')

  await expect(signInHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/sign-in?redirect=%2F')
})

test('a sign-out that fails says so and stays on the journal', async ({ page }) => {
  await signUp(page)
  await page.goto('/')
  await page.route('**/api/auth/sign-out', (route) => route.fulfill({ status: 500 }))

  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(page.getByRole('alert')).toHaveText("Couldn't sign out. Try again.")
  await expect(journalHeading(page)).toBeVisible()
  await expect(page).toHaveURL('/')
})
