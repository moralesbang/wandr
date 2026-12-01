import { expect, type Page } from '@playwright/test'

type NewWalk = { title?: string; date?: string }

export async function createWalk(page: Page, walk: NewWalk = {}): Promise<string> {
  const response = await page.request.post('/api/walks', {
    data: { title: 'Morning at the park', date: '2026-11-21', ...walk },
  })
  expect(response.status()).toBe(201)
  const created: { id: string } = await response.json()
  return created.id
}
