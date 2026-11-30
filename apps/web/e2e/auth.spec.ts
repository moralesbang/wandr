import { AxeBuilder } from '@axe-core/playwright'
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

test('a session check that fails still shows the Sign in and Sign up forms', async ({ page }) => {
  await page.route('**/api/auth/session', (route) => route.fulfill({ status: 500 }))

  // The query retries before it gives up.
  await page.goto('/sign-in')
  await expect(signInHeading(page)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByLabel('Email')).toBeVisible()

  await page.goto('/sign-up')
  await expect(page.getByRole('heading', { name: 'Sign up', level: 1 })).toBeVisible({
    timeout: 20_000,
  })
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

test('a field shows no error until the form is submitted, then its error clears as it is fixed', async ({
  page,
}) => {
  await page.goto('/sign-up')
  const email = page.getByLabel('Email')
  const emailField = page.getByRole('group').filter({ has: email })

  await email.fill('walker@')
  await page.keyboard.press('Tab')
  await expect(emailField).not.toContainText('Enter a valid email.')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')

  await page.getByRole('button', { name: 'Sign up' }).click()
  await expect(emailField).toContainText('Enter a valid email.')
  await expect(email).toBeFocused()

  await email.pressSequentially('example.com')
  await expect(emailField).not.toContainText('Enter a valid email.')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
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

test.describe('Form states', () => {
  test('sending disables the button, keeps its word, and a second Enter sends nothing more', async ({
    page,
  }) => {
    let requests = 0
    let release: (() => void) | undefined
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/api/auth/sign-in', async (route) => {
      requests += 1
      await held
      await route.continue()
    })
    await page.goto('/sign-in')
    await page.getByLabel('Email').fill('walker@example.com')
    await page.getByLabel('Password').fill('a-long-test-password')
    await page.getByLabel('Password').press('Enter')

    const submit = page.getByRole('button', { name: 'Sign in' })
    await expect(submit).toBeDisabled()
    await expect(submit).toHaveAttribute('aria-busy', 'true')
    await page.getByLabel('Password').press('Enter')
    release?.()

    await expect(page.getByRole('alert')).toBeVisible()
    expect(requests).toBe(1)
  })

  test("a 429 shows the API's message", async ({ page }) => {
    await page.route('**/api/auth/sign-in', (route) =>
      route.fulfill({
        status: 429,
        json: {
          error: {
            code: 'too_many_requests',
            message: 'Too many attempts. Try again in a few minutes.',
          },
        },
      }),
    )
    await page.goto('/sign-in')
    await signIn(page, 'walker@example.com', 'a-long-test-password')

    await expect(page.getByRole('alert')).toHaveText(
      'Too many attempts. Try again in a few minutes.',
    )
  })

  test("a 500 says the screen couldn't sign in, or couldn't create the account", async ({
    page,
  }) => {
    await page.route('**/api/auth/sign-*', (route) => route.fulfill({ status: 500 }))

    await page.goto('/sign-in')
    await signIn(page, 'walker@example.com', 'a-long-test-password')
    await expect(page.getByRole('alert')).toHaveText("Couldn't sign you in. Try again.")

    await page.goto('/sign-up')
    await fillSignUp(page, 'walker@example.com', 'a-long-test-password')
    await expect(page.getByRole('alert')).toHaveText("Couldn't create your account. Try again.")
  })

  test("focus moves to the first field with an error, or to the Alert when it isn't a field's", async ({
    page,
  }) => {
    await page.goto('/sign-up')
    await fillSignUp(page, 'walker@example.com', 'seven77')

    const password = page.getByLabel('Password')
    await expect(password).toBeFocused()
    await expect(password).toHaveAttribute('aria-invalid', 'true')
    await expect(password).toHaveAccessibleDescription('Use at least 8 characters.')

    await page.goto('/sign-in')
    await signIn(page, 'nobody@example.com', 'a-long-test-password')

    await expect(page.getByRole('alert')).toBeFocused()
  })
})

test('AC6: both screens work by keyboard, fit 360 px with 44 px targets, and pass axe in light and dark', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })

  for (const [path, title, link] of [
    ['/sign-in', 'Sign in', 'Sign up'],
    ['/sign-up', 'Sign up', 'Sign in'],
  ] as const) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()

    await page.keyboard.press('Tab')
    await expect(page.getByLabel('Email')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByLabel('Password')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: title })).toBeFocused()
    // Safari leaves links out of the Tab order unless the visitor turns them on; Option-Tab
    // is how its users reach them.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    await expect(page.getByRole('link', { name: link })).toBeFocused()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    await expect(page.getByRole('button', { name: title })).toBeInViewport()

    for (const target of [
      page.getByLabel('Email'),
      page.getByLabel('Password'),
      page.getByRole('button', { name: title }),
      page.getByRole('link', { name: link }),
    ]) {
      const box = (await target.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.width).toBeGreaterThanOrEqual(44)
    }
  }

  // Keyboard only, end to end: type, Tab, type, Enter.
  const email = `walker-${crypto.randomUUID()}@example.com`
  await page.goto('/sign-up')
  await expect(signUpHeading(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.type(email)
  await page.keyboard.press('Tab')
  await page.keyboard.type('a-long-test-password')
  await page.keyboard.press('Enter')
  await expect(journalHeading(page)).toBeVisible()

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const path of ['/', '/sign-in', '/sign-up']) {
      if (path === '/sign-in') await page.context().clearCookies()
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations, `${path} in ${colorScheme}`).toEqual([])
    }
    if (colorScheme === 'light') await signUp(page)
  }
})

test.describe('Other tabs', () => {
  test('signing out in one tab sends the others to Sign in', async ({ page, context }) => {
    await signUp(page)
    await page.goto('/')
    const other = await context.newPage()
    await other.goto('/?ref=tab')
    await expect(journalHeading(other)).toBeVisible()

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(signInHeading(page)).toBeVisible()

    await expect(signInHeading(other)).toBeVisible()
    await expect(other).toHaveURL('/sign-in?redirect=%2F%3Fref%3Dtab')
  })

  test('signing in in one tab takes the others on to the page they asked for', async ({
    page,
    context,
  }) => {
    const email = await signUp(page)
    await context.clearCookies()
    await page.goto('/sign-in')
    const other = await context.newPage()
    await other.goto('/?ref=tab')
    await expect(signInHeading(other)).toBeVisible()

    await signIn(page, email, 'a-long-test-password')
    await expect(journalHeading(page)).toBeVisible()

    await expect(journalHeading(other)).toBeVisible()
    await expect(other).toHaveURL('/?ref=tab')
  })
})
