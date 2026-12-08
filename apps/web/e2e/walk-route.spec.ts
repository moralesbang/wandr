import { expect, test, type Page } from '@playwright/test'
import { signUp } from './support/accounts'
import { createWalk, saveRouteOnServer } from './support/walks'

const MAP_LOADS = 30_000

const SEEDED_FAR_APART = [
  { lat: 10, lng: -30 },
  { lat: 20, lng: 0 },
  { lat: 30, lng: 30 },
]

const point = (page: Page, n: number) =>
  page.getByRole('button', { name: `Point ${n}`, exact: true })
const deletePointButton = (page: Page) =>
  page.getByRole('button', { name: 'Delete point', exact: true })

async function pickTool(page: Page, tool: 'View' | 'Add find' | 'Route') {
  const radio = page
    .getByRole('radiogroup', { name: 'Map tools' })
    .getByRole('radio', { name: tool, exact: true })
  await radio.click()
  await expect(radio).toBeChecked()
}

async function openSeededWalk(page: Page) {
  await signUp(page)
  const walkId = await createWalk(page)
  await saveRouteOnServer(page, walkId, SEEDED_FAR_APART)
  await page.goto(`/walks/${walkId}`)
  await expect(point(page, 1)).toBeVisible({ timeout: MAP_LOADS })
  await pickTool(page, 'Route')
}

test.describe('selecting a route point', () => {
  test('E4: tapping a point shows Delete point and sends no save', async ({ page }) => {
    await openSeededWalk(page)
    const saves: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'PUT') saves.push(request.url())
    })

    await point(page, 2).click()

    await expect(deletePointButton(page)).toBeVisible()
    expect(saves).toEqual([])
  })

  test('D6: tapping the same point again unselects it', async ({ page }) => {
    await openSeededWalk(page)
    await point(page, 2).click()
    await expect(deletePointButton(page)).toBeVisible()

    await point(page, 2).click()

    await expect(deletePointButton(page)).toHaveCount(0)
  })

  test('E6: picking View hides Delete point', async ({ page }) => {
    await openSeededWalk(page)
    await point(page, 2).click()
    await expect(deletePointButton(page)).toBeVisible()

    await pickTool(page, 'View')

    await expect(deletePointButton(page)).toHaveCount(0)
  })

  test('E6: Escape hides Delete point', async ({ page }) => {
    await openSeededWalk(page)
    await point(page, 2).click()
    await expect(deletePointButton(page)).toBeVisible()

    await page.keyboard.press('Escape')

    await expect(deletePointButton(page)).toHaveCount(0)
  })
})
