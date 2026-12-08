import { expect, test, type Locator, type Page } from '@playwright/test'
import { signUp } from './support/accounts'
import { createFind, createWalk, saveRouteOnServer } from './support/walks'

const MAP_LOADS = 30_000

const IPHONE_15_SCREEN = { width: 393, height: 852 }
test.use({ viewport: IPHONE_15_SCREEN })

type Tool = 'View' | 'Add find' | 'Route'
type Key = 'Delete' | 'Backspace'
const KEYS: Key[] = ['Delete', 'Backspace']

const points = (page: Page) => page.getByRole('button', { name: /^Point \d+$/ })
const point = (page: Page, n: number) =>
  page.getByRole('button', { name: `Point ${n}`, exact: true })
const SEEDED_TEN = Array.from({ length: 10 }, (_, i) => ({
  lat: i % 2 === 0 ? 10 : 30,
  lng: -150 + i * 30,
}))
const clearRoute = (page: Page) => page.getByRole('button', { name: 'Clear route', exact: true })
const deletePointButton = (page: Page) =>
  page.getByRole('button', { name: 'Delete point', exact: true })

async function pickTool(page: Page, tool: Tool) {
  const radio = page
    .getByRole('radiogroup', { name: 'Map tools' })
    .getByRole('radio', { name: tool, exact: true })
  await expect(radio).toBeVisible()
  await radio.click()
  await expect(radio).toBeChecked()
}

async function openWalk(page: Page, walkId: string) {
  await page.goto(`/walks/${walkId}`)
  await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
  await pickTool(page, 'Route')
  await expect(points(page)).toHaveCount(10)
}

async function drawSampleRoute(page: Page) {
  await signUp(page)
  const walkId = await createWalk(page)
  await saveRouteOnServer(page, walkId, SEEDED_TEN)
  await openWalk(page, walkId)
  return walkId
}

async function restoreRoute(page: Page, walkId: string) {
  await saveRouteOnServer(page, walkId, SEEDED_TEN)
  await page.reload()
  await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
  await pickTool(page, 'Route')
  await expect(points(page)).toHaveCount(10)
}

async function keepPageOnBackspace(page: Page) {
  await page.evaluate(() => {
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace') event.preventDefault()
    })
  })
}

async function focusPoint(page: Page, n: number): Promise<Locator> {
  const target = point(page, n)
  await expect(target).toBeVisible()
  await target.focus()
  await expect(target).toBeFocused()
  return target
}

async function centers(page: Page): Promise<{ x: number; y: number }[]> {
  return points(page).evaluateAll((buttons) =>
    buttons.map((button) => {
      const box = button.getBoundingClientRect()
      return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }
    }),
  )
}

test.describe('deleting a route point with the keyboard', () => {
  for (const key of KEYS) {
    test(`AC1/AC2: ${key} on a focused "Point 3" removes it in the Route tool`, async ({
      page,
    }) => {
      await drawSampleRoute(page)
      await focusPoint(page, 3)

      await page.keyboard.press(key)

      await expect(points(page)).toHaveCount(9)
      await expect(point(page, 10)).toHaveCount(0)
    })
  }

  test('AC3: the other points keep their order and places', async ({ page }) => {
    await drawSampleRoute(page)
    const before = await centers(page)
    expect(before).toHaveLength(10)
    await focusPoint(page, 3)

    await page.keyboard.press('Delete')

    await expect(points(page)).toHaveCount(9)
    const expected = before.filter((_, index) => index !== 2)
    expect(await centers(page)).toEqual(expected)
  })

  for (const tool of ['View', 'Add find'] as const) {
    for (const key of KEYS) {
      test(`AC4: ${key} on a focused point removes nothing in the ${tool} tool`, async ({
        page,
      }) => {
        const walkId = await drawSampleRoute(page)
        await focusPoint(page, 3)
        await page.keyboard.press(key)
        await expect(points(page)).toHaveCount(9)

        await restoreRoute(page, walkId)
        await pickTool(page, tool)
        await focusPoint(page, 3)
        await keepPageOnBackspace(page)
        await page.keyboard.press(key)

        await expect(points(page)).toHaveCount(10)
        await expect(point(page, 3)).toBeVisible()
      })
    }
  }

  for (const key of KEYS) {
    test(`AC5: ${key} on the "Clear route" button removes no point in the Route tool`, async ({
      page,
    }) => {
      const walkId = await drawSampleRoute(page)
      await focusPoint(page, 3)
      await page.keyboard.press(key)
      await expect(points(page)).toHaveCount(9)

      await restoreRoute(page, walkId)
      await clearRoute(page).focus()
      await expect(clearRoute(page)).toBeFocused()
      await keepPageOnBackspace(page)
      await page.keyboard.press(key)

      await expect(points(page)).toHaveCount(10)
    })
  }

  for (const key of KEYS) {
    test(`E9: ${key} after a click on a midpoint handle removes nothing`, async ({ page }) => {
      await drawSampleRoute(page)
      const handles = page.getByRole('button', { name: 'Insert a point here' })
      await expect(handles).toHaveCount(9)
      await handles.nth(3).click()
      await keepPageOnBackspace(page)

      await page.keyboard.press(key)

      await expect(points(page)).toHaveCount(10)
      await expect(handles).toHaveCount(9)
    })

    test(`E9: ${key} after a click on a find removes nothing`, async ({ page }) => {
      const walkId = await drawSampleRoute(page)
      await createFind(page, walkId, { lat: 45, lng: -30, note: 'Iron gate' })
      await page.reload()
      await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
      await pickTool(page, 'Route')
      await expect(points(page)).toHaveCount(10)
      await page.getByRole('button', { name: 'Iron gate' }).first().click()
      await keepPageOnBackspace(page)

      await page.keyboard.press(key)

      await expect(points(page)).toHaveCount(10)
      await expect(page.getByRole('button', { name: 'Iron gate' }).first()).toBeVisible()
    })

    test(`E9: ${key} after a click on the empty map removes nothing`, async ({ page }) => {
      await drawSampleRoute(page)
      await pickTool(page, 'View')
      const box = (await page.locator('.maplibregl-canvas').boundingBox())!
      await page.mouse.click(box.x + box.width * 0.15, box.y + box.height * 0.85)
      await keepPageOnBackspace(page)

      await page.keyboard.press(key)

      await expect(points(page)).toHaveCount(10)
    })
  }

  test('AC6: the "Delete point" button is not shown after a key deletion', async ({ page }) => {
    await drawSampleRoute(page)
    await point(page, 5).click()
    await expect(deletePointButton(page)).toBeVisible()
    await focusPoint(page, 5)

    await page.keyboard.press('Delete')

    await expect(points(page)).toHaveCount(9)
    await expect(deletePointButton(page)).toHaveCount(0)
  })

  test('A5: focus moves to the point that takes its place, the previous one after the last, then the Route tool', async ({
    page,
  }) => {
    await drawSampleRoute(page)
    await focusPoint(page, 3)
    await page.keyboard.press('Delete')
    await expect(points(page)).toHaveCount(9)
    await expect(point(page, 3)).toBeFocused()

    await focusPoint(page, 9)
    await page.keyboard.press('Delete')
    await expect(points(page)).toHaveCount(8)
    await expect(point(page, 8)).toBeFocused()

    for (let left = 8; left > 1; left--) {
      await focusPoint(page, 1)
      await page.keyboard.press('Delete')
      await expect(points(page)).toHaveCount(left - 1)
    }
    await page.keyboard.press('Delete')
    await expect(points(page)).toHaveCount(0)
    await expect(
      page.getByRole('radiogroup', { name: 'Map tools' }).getByRole('radio', { name: 'Route' }),
    ).toBeFocused()
  })
})
