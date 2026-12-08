import { expect, test, type Page } from '@playwright/test'

type NewWalk = { title?: string; date?: string }

export async function createWalk(page: Page, walk: NewWalk = {}): Promise<string> {
  const response = await page.request.post('/api/walks', {
    data: { title: 'Morning at the park', date: '2026-11-21', ...walk },
  })
  expect(response.status()).toBe(201)
  const created: { id: string } = await response.json()
  return created.id
}

type FindContents = { note: string | null; photoId: string | null }
type Position = { lat: number; lng: number }
type AddedFind = FindContents & Position & { id: string }
type AddedPoint = Position & { id: string }

export async function addToWalkResponse(
  page: Page,
  walkId: string,
  added: { finds?: AddedFind[]; route?: AddedPoint[] },
) {
  await page.route(`**/api/walks/${walkId}`, async (route) => {
    if (route.request().method() !== 'GET') return route.continue()
    const response = await route.fetch()
    const walk: object = await response.json()
    return route.fulfill({ response, json: { ...walk, ...added } })
  })
}

export async function deleteWalkOnServer(page: Page, walkId: string) {
  const response = await page.request.delete(`/api/walks/${walkId}`, {
    headers: { Origin: new URL(page.url()).origin },
  })
  expect(response.status()).toBe(204)
}

export async function createFind(
  page: Page,
  walkId: string,
  find: Position & { note: string },
): Promise<string> {
  const response = await page.request.post(`/api/walks/${walkId}/finds`, {
    data: find,
    headers: { Origin: new URL(page.url()).origin },
  })
  expect(response.status()).toBe(201)
  const walk: { finds: { id: string; note: string | null }[] } = await response.json()
  return walk.finds.find(({ note }) => note === find.note)!.id
}

function originFromBaseUrl() {
  return { Origin: new URL(test.info().project.use.baseURL!).origin }
}

export async function saveRouteOnServer(
  page: Page,
  walkId: string,
  points: (Position & { id?: string })[],
) {
  const response = await page.request.put(`/api/walks/${walkId}/route`, {
    data: points,
    headers: originFromBaseUrl(),
  })
  expect(response.status()).toBe(200)
}

export async function routeOnServer(page: Page, walkId: string): Promise<AddedPoint[]> {
  const response = await page.request.get(`/api/walks/${walkId}`)
  expect(response.status()).toBe(200)
  const walk: { route: AddedPoint[] } = await response.json()
  return walk.route
}
