import { expect, test, type Locator, type Page } from '@playwright/test'
import { signUp } from './support/accounts'
import { createWalk, routeOnServer, saveRouteOnServer } from './support/walks'

const MAP_LOADS = 30_000

const IPHONE_15_SCREEN = { width: 393, height: 852 }
test.use({ viewport: IPHONE_15_SCREEN })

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
  await openWalk(page, walkId)
  return walkId
}

async function openWalk(page: Page, walkId: string) {
  await page.goto(`/walks/${walkId}`)
  await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
  await pickTool(page, 'Route')
}

type Pixel = { x: number; y: number }

async function centerOf(locator: Locator): Promise<Pixel> {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function emptySpot(page: Page): Promise<Pixel> {
  const box = (await page.locator('.maplibregl-canvas').boundingBox())!
  return { x: box.x + box.width * 0.15, y: box.y + box.height * 0.85 }
}

async function dragFromTo(page: Page, from: Pixel, to: Pixel) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 })
  await page.mouse.move(to.x, to.y, { steps: 5 })
  await page.mouse.up()
}

async function wheelZoomWhereMobileWebKitHasNoWheel(page: Page) {
  if (test.info().project.name === 'webkit') {
    await page.locator('.maplibregl-canvas').dispatchEvent('wheel', { deltaY: -200 })
    return
  }
  await page.mouse.wheel(0, -200)
}

const saveRequests = (page: Page) => {
  const saves: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'PUT') saves.push(request.url())
  })
  return saves
}

async function waitForSaved(page: Page, walkId: string, count: number) {
  await expect.poll(async () => (await routeOnServer(page, walkId)).length).toBe(count)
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

test.describe('saving the route', () => {
  test('AC1/E5: each gesture is on the server after a reload, down to an empty route', async ({
    page,
  }) => {
    const walkId = await openSeededWalk(page)

    const spot = await emptySpot(page)
    await page.mouse.click(spot.x, spot.y)
    await waitForSaved(page, walkId, 4)
    await page.reload()
    await expect(point(page, 4)).toBeVisible({ timeout: MAP_LOADS })
    const afterAppend = await routeOnServer(page, walkId)
    expect(afterAppend.slice(0, 3).map(({ lat, lng }) => ({ lat, lng }))).toEqual(
      SEEDED_FAR_APART,
    )

    await pickTool(page, 'Route')
    const from = await centerOf(point(page, 2))
    await dragFromTo(page, from, { x: from.x + 60, y: from.y + 60 })
    await expect
      .poll(async () => (await routeOnServer(page, walkId))[1]!.lng)
      .not.toBe(SEEDED_FAR_APART[1]!.lng)
    const moved = await routeOnServer(page, walkId)
    expect(moved.map(({ id }) => id)).toEqual(afterAppend.map(({ id }) => id))

    const handle = page.getByRole('button', { name: 'Insert a point here' }).nth(1)
    const handleAt = await centerOf(handle)
    await dragFromTo(page, handleAt, { x: handleAt.x - 40, y: handleAt.y - 40 })
    await waitForSaved(page, walkId, 5)
    await page.reload()
    await expect(point(page, 5)).toBeVisible({ timeout: MAP_LOADS })
    const inserted = await routeOnServer(page, walkId)
    expect(inserted.slice(0, 2).map(({ id }) => id)).toEqual(moved.slice(0, 2).map(({ id }) => id))
    expect(inserted[3]!.id).toBe(moved[2]!.id)

    await pickTool(page, 'Route')
    await point(page, 2).click()
    await deletePointButton(page).click()
    await waitForSaved(page, walkId, 4)

    await point(page, 1).focus()
    await page.keyboard.press('Delete')
    await waitForSaved(page, walkId, 3)

    for (let left = 3; left > 1; left--) {
      await point(page, 1).click()
      await deletePointButton(page).click()
      await waitForSaved(page, walkId, left - 1)
    }
    await point(page, 1).click()
    await deletePointButton(page).click()
    await waitForSaved(page, walkId, 0)
    await expect(page.getByRole('button', { name: 'Clear route', exact: true })).toBeDisabled()
    await page.reload()
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
    await pickTool(page, 'Route')
    await expect(page.getByRole('button', { name: 'Clear route', exact: true })).toBeDisabled()
    expect(await routeOnServer(page, walkId)).toEqual([])
  })

  test('AC2: dragging the empty map and the wheel send no save', async ({ page }) => {
    const walkId = await openSeededWalk(page)
    const saves = saveRequests(page)
    const before = await routeOnServer(page, walkId)
    const spot = await emptySpot(page)

    await dragFromTo(page, spot, { x: spot.x + 50, y: spot.y - 30 })
    await wheelZoomWhereMobileWebKitHasNoWheel(page)
    await page.waitForTimeout(500)

    expect(saves).toEqual([])
    expect(await routeOnServer(page, walkId)).toEqual(before)
  })

  test('E1/E2: edits made while saves are held all land, in order, under their ids', async ({
    page,
  }) => {
    const walkId = await openSeededWalk(page)
    const bodies: { id?: string }[][] = []
    const statuses: number[] = []
    const gate = { open: false }
    await page.route(`**/api/walks/${walkId}/route`, async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      bodies.push(route.request().postDataJSON())
      await expect.poll(() => gate.open, { timeout: 60_000 }).toBe(true)
      const response = await route.fetch()
      statuses.push(response.status())
      return route.fulfill({ response })
    })

    const spot = await emptySpot(page)
    await page.mouse.click(spot.x, spot.y)
    await expect(point(page, 4)).toBeVisible()
    const from = await centerOf(point(page, 4))
    await dragFromTo(page, from, { x: from.x + 30, y: from.y - 80 })
    await point(page, 4).click()
    await deletePointButton(page).click()
    await expect(point(page, 4)).toHaveCount(0)
    await expect.poll(() => bodies.length).toBe(1)

    gate.open = true
    await expect.poll(() => statuses.length).toBe(3)
    expect(bodies.map((body) => body.length)).toEqual([4, 4, 3])
    expect(statuses).toEqual([200, 200, 200])
    const onServer = await routeOnServer(page, walkId)
    expect(onServer.map(({ id }) => id)).toEqual(bodies[2]!.map(({ id }) => id))
    expect(onServer).toHaveLength(3)
  })
})

async function clickSpot(page: Page, up: number) {
  const spot = await emptySpot(page)
  await page.mouse.click(spot.x, spot.y - up)
}

test.describe('a save that fails', () => {
  test('AC4/E3: the edit stays, Try again and a later edit save it, and the alert goes', async ({
    page,
  }) => {
    const walkId = await openSeededWalk(page)
    const gate = { failing: true }
    await page.route(`**/api/walks/${walkId}/route`, (route) => {
      if (route.request().method() !== 'PUT' || !gate.failing) return route.continue()
      return route.fulfill({ status: 500, json: { error: 'boom' } })
    })
    const alert = page.getByText("Couldn't save. Your changes are still here.")
    const tryAgain = page.getByRole('button', { name: 'Try again', exact: true })

    await clickSpot(page, 0)
    await expect(alert).toHaveCount(1)
    await expect(tryAgain).toBeVisible()
    await expect(point(page, 4)).toBeVisible()
    expect(await routeOnServer(page, walkId)).toHaveLength(3)

    await clickSpot(page, 120)
    await expect(point(page, 5)).toBeVisible()
    await expect(alert).toHaveCount(1)

    await page.reload()
    await expect(page.locator('.maplibregl-canvas')).toBeVisible({ timeout: MAP_LOADS })
    await expect(point(page, 3)).toBeVisible()
    await expect(point(page, 4)).toHaveCount(0)

    await pickTool(page, 'Route')
    await clickSpot(page, 0)
    await expect(alert).toHaveCount(1)
    gate.failing = false
    await tryAgain.click()
    await waitForSaved(page, walkId, 4)
    await expect(alert).toHaveCount(0)

    gate.failing = true
    await clickSpot(page, 120)
    await expect(point(page, 5)).toBeVisible()
    await expect(alert).toHaveCount(1)
    gate.failing = false
    await clickSpot(page, 240)
    await waitForSaved(page, walkId, 6)
    await expect(alert).toHaveCount(0)
  })

  test('D5/E3: the alert stays while a later save is in flight, and goes when it succeeds', async ({
    page,
  }) => {
    const walkId = await openSeededWalk(page)
    const gate = { failing: true, release: () => {} }
    await page.route(`**/api/walks/${walkId}/route`, async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      if (gate.failing) return route.fulfill({ status: 500, json: { error: 'boom' } })
      await new Promise<void>((resolve) => (gate.release = resolve))
      return route.continue()
    })
    const alert = page.getByText("Couldn't save. Your changes are still here.")

    await clickSpot(page, 0)
    await expect(alert).toHaveCount(1)

    gate.failing = false
    await clickSpot(page, 120)
    await expect(point(page, 5)).toBeVisible()
    await expect(alert).toHaveCount(1)

    gate.release()
    await waitForSaved(page, walkId, 5)
    await expect(alert).toHaveCount(0)
  })

  test('E8: a 404 shows the walk not-found screen', async ({ page }) => {
    const walkId = await openSeededWalk(page)
    await page.route(`**/api/walks/${walkId}/route`, (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      return route.fulfill({ status: 404, json: { error: 'not found' } })
    })

    await clickSpot(page, 0)

    await expect(page.getByRole('heading', { name: "This walk isn't here." })).toBeVisible()
  })
})

test.describe('clearing the route', () => {
  test('AC3/E7: Cancel keeps the route, confirming saves an empty one', async ({ page }) => {
    const walkId = await openSeededWalk(page)
    const saves = saveRequests(page)
    const clear = page.getByRole('button', { name: 'Clear route', exact: true })
    const dialog = page.getByRole('alertdialog')

    await clear.click()
    await expect(dialog).toContainText("Clear the route?")
    await expect(dialog).toContainText("Its points can't be brought back.")
    const buttons = dialog.getByRole('button')
    await expect(buttons).toHaveText(['Cancel', 'Clear route'])
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(point(page, 3)).toBeVisible()
    expect(saves).toHaveLength(0)
    expect(await routeOnServer(page, walkId)).toHaveLength(3)

    await clear.click()
    await dialog.getByRole('button', { name: 'Clear route', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(point(page, 1)).toHaveCount(0)
    await expect(clear).toBeDisabled()
    await waitForSaved(page, walkId, 0)
  })

  test('AC3: a one-point route shows one Point 1 and no midpoint handle', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await saveRouteOnServer(page, walkId, [{ lat: 10, lng: -30 }])
    await openWalk(page, walkId)

    await expect(point(page, 1)).toBeVisible()
    await expect(point(page, 2)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Insert a point here' })).toHaveCount(0)
  })
})
