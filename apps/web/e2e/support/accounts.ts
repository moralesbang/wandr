import { expect, type Page } from '@playwright/test'

// Signs a new account up through the API, for the specs that need a signed-in page and aren't
// about the forms. `page.request` shares the page's cookies, so the page is signed in afterwards.
// A fresh email each time: no test depends on another's state or on the sign-in throttle.
export async function signUp(page: Page): Promise<string> {
  const email = `walker-${crypto.randomUUID()}@example.com`
  const response = await page.request.post('/api/auth/sign-up', {
    data: { email, password: 'a-long-test-password' },
  })
  expect(response.status()).toBe(201)
  return email
}
