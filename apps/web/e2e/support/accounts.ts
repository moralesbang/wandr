import { expect, type Page } from '@playwright/test'

export async function signUp(page: Page): Promise<string> {
  const email = `walker-${crypto.randomUUID()}@example.com`
  const response = await page.request.post('/api/auth/sign-up', {
    data: { email, password: 'a-long-test-password' },
  })
  expect(response.status()).toBe(201)
  return email
}
