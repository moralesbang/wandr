import { expect, type Page } from '@playwright/test'

// Signs a new account up through the API, for the specs that need a signed-in page and aren't
// about the forms. A fresh email each time: no test depends on another's state or on the
// sign-in throttle.
//
// The request goes from inside the page, not through `page.request`: on Linux, WebKit keeps the
// `Secure` cookie the page's own fetch receives over http://localhost, but doesn't send one that
// `page.request` received (seen in CI; macOS sends both). The page is left on Sign in, and the
// caller's next `goto` loads with the new session.
export async function signUp(page: Page): Promise<string> {
  const email = `walker-${crypto.randomUUID()}@example.com`
  if (!page.url().startsWith('http')) await page.goto('/sign-in')
  const status = await page.evaluate(
    async (credentials) =>
      (
        await fetch('/api/auth/sign-up', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(credentials),
        })
      ).status,
    { email, password: 'a-long-test-password' },
  )
  expect(status).toBe(201)
  return email
}
