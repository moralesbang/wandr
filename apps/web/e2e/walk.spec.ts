import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator, type Page, type Route } from '@playwright/test'
import { signUp } from './support/accounts'
import { navigateInApp } from './support/navigation'
import { addToWalkResponse, createFind, createWalk, deleteWalkOnServer } from './support/walks'

const notFoundHeading = (page: Page) =>
  page.getByRole('heading', { name: "This walk isn't here.", level: 1 })

const tool = (page: Page, name: 'View' | 'Add find' | 'Route') =>
  page.getByRole('radiogroup', { name: 'Map tools' }).getByRole('radio', { name, exact: true })

const mapCanvas = (page: Page) => page.locator('.maplibregl-canvas')

const countGets = (page: Page, walkId: string) => {
  const gets: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === `/api/walks/${walkId}`) {
      gets.push(request.url())
    }
  })
  return gets
}

async function expectNotFoundPage(page: Page) {
  await expect(notFoundHeading(page)).toBeVisible({ timeout: 20_000 })
  await expect(page).toHaveTitle('Walk not found · Wandr')
  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Journal' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(header).not.toContainText('Wandr')
}

test.describe('AC4: a walk that is not there says so', () => {
  const cases: [string, string][] = [
    ['an unknown walk', crypto.randomUUID()],
    ['an ID that is not a UUID', 'not-a-uuid'],
  ]

  for (const [name, walkId] of cases) {
    test(`${name} shows Not found after a single request`, async ({ page }) => {
      await signUp(page)
      const gets = countGets(page, walkId)

      await page.goto(`/walks/${walkId}`)

      await expectNotFoundPage(page)
      expect(gets).toHaveLength(1)

      await page.getByRole('link', { name: 'Back to your journal' }).click()
      await expect(page).toHaveURL('/')
    })
  }

  test("another account's walk shows Not found", async ({ page, context }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await context.clearCookies()
    await signUp(page)
    const gets = countGets(page, walkId)

    await page.goto(`/walks/${walkId}`)

    await expectNotFoundPage(page)
    expect(gets).toHaveLength(1)
  })
})

test.describe('the Walk screen', () => {
  test("a walk of yours shows its title under the journal's header", async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page, { title: 'Laureles at dawn' })

    await page.goto(`/walks/${walkId}`)

    await expect(page.getByRole('heading', { name: 'Laureles at dawn', level: 1 })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page).toHaveTitle('Laureles at dawn · Wandr')
    const header = page.getByRole('banner')
    await expect(header.getByRole('link', { name: 'Journal' })).toBeVisible()
    await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
    await expect(header).not.toContainText('Wandr')
  })

  test('while it loads, skeletons stand in for the screen and say Loading', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    const held: Route[] = []
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
    await page.route(`**/api/walks/${walkId}`, (route) => {
      held.push(route)
    })

    await navigateInApp(page, `/walks/${walkId}`)

    await expect(page.getByText('Loading', { exact: true })).toBeAttached()
    await expect(page.locator('[aria-busy="true"]')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Journal' })).toBeVisible()
    await Promise.all(held.map((route) => route.continue()))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Morning at the park')
  })

  test('the journal keeps the Wandr header', async ({ page }) => {
    await signUp(page)

    await page.goto('/')

    const header = page.getByRole('banner')
    await expect(header).toContainText('Wandr')
    await expect(header.getByRole('link', { name: 'Journal' })).toHaveCount(0)
  })
})

test.describe('AC1: a new walk opens with the day of the walker', () => {
  test.use({ timezoneId: 'America/Bogota' })

  test('the date starts on the local day, even when UTC is already tomorrow', async ({ page }) => {
    await signUp(page)
    await page.clock.setFixedTime(new Date('2026-11-22T03:30:00Z'))

    await page.goto('/walks/new')

    await expect(page.getByRole('heading', { name: 'New walk', level: 1 })).toBeVisible()
    await expect(page).toHaveTitle('New walk · Wandr')
    await expect(page.getByLabel('Date')).toHaveValue('2026-11-21')
  })

  test('an empty title or date says so and sends nothing', async ({ page }) => {
    await signUp(page)
    const posts: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/walks') {
        posts.push(request.url())
      }
    })
    await page.goto('/walks/new')
    await page.getByLabel('Date').fill('')

    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('Give your walk a name.')).toBeVisible()
    await expect(page.getByText('Pick the day of the walk.')).toBeVisible()
    await expect(page.getByLabel('Title')).toBeFocused()
    expect(posts).toHaveLength(0)
  })

  test('saving opens the walk, and Back does not return to the form', async ({ page }) => {
    await signUp(page)
    const posts: string[] = []
    const held: Route[] = []
    await page.route('**/api/walks', (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      posts.push(route.request().url())
      held.push(route)
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Journal', level: 1 })).toBeVisible()
    await navigateInApp(page, '/walks/new')
    await page.getByLabel('Title').fill('  Evening by the river  ')
    await page.getByLabel('Date').fill('2026-11-21')

    await page.getByLabel('Title').press('Enter')
    await page.getByLabel('Title').press('Enter')

    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()
    await expect.poll(() => posts.length).toBe(1)
    await Promise.all(held.map((route) => route.continue()))

    await expect(
      page.getByRole('heading', { name: 'Evening by the river', level: 1 }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/walks\/[0-9a-f-]{36}$/)
    await expect(tool(page, 'Add find')).toBeChecked()
    await expect(tool(page, 'Route')).toBeDisabled()
    expect(posts).toHaveLength(1)

    await page.goBack()
    await expect(page).toHaveURL('/')
  })

  test('a failed save keeps both fields and Try again saves them', async ({ page }) => {
    await signUp(page)
    let failing = true
    await page.route('**/api/walks', (route) => {
      if (route.request().method() === 'POST' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.goto('/walks/new')
    await page.getByLabel('Title').fill('Hill path')
    await page.getByLabel('Date').fill('2026-11-20')

    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByRole('alert')).toContainText(
      "Couldn't save. Your changes are still here.",
    )
    await expect(page.getByLabel('Title')).toHaveValue('Hill path')
    await expect(page.getByLabel('Date')).toHaveValue('2026-11-20')

    failing = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('heading', { name: 'Hill path', level: 1 })).toBeVisible()
  })
})

const IRON_GATE = crypto.randomUUID()
const PHOTO_ONLY = crypto.randomUUID()
const CANAL_BRIDGE = crypto.randomUUID()

const sampleFinds = [
  { id: IRON_GATE, lat: 6.25, lng: -75.57, note: 'Iron gate\nwith a second line', photoId: null },
  { id: PHOTO_ONLY, lat: 6.26, lng: -75.58, note: null, photoId: crypto.randomUUID() },
  {
    id: CANAL_BRIDGE,
    lat: 6.27,
    lng: -75.59,
    note: '\r\n  \r\nCanal bridge\r\nmore',
    photoId: crypto.randomUUID(),
  },
]

const sampleRoute = [
  { id: crypto.randomUUID(), lat: 6.25, lng: -75.57 },
  { id: crypto.randomUUID(), lat: 6.26, lng: -75.58 },
]

test.describe('AC5: the Walk screen shows the walk beside its map', () => {
  test('the list counts the finds and names each by its note or photo', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds })

    await page.goto(`/walks/${walkId}`)

    await expect(page.getByRole('heading', { name: '3 finds' })).toBeVisible({ timeout: 20_000 })
    const rows = page.getByRole('listitem').filter({ hasText: /Note|Photo/ })
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(0)).toContainText('Iron gate')
    await expect(rows.nth(0)).toContainText('Note')
    await expect(rows.nth(0)).not.toContainText('with a second line')
    await expect(rows.nth(1)).toContainText('Photo')
    await expect(rows.nth(2)).toContainText('Canal bridge')
    await expect(rows.nth(2)).toContainText('Note and photo')
  })

  test('a walk with one find says "1 find" and one with none says "0 finds"', async ({ page }) => {
    await signUp(page)
    const empty = await createWalk(page)
    const one = await createWalk(page)
    await addToWalkResponse(page, one, { finds: sampleFinds.slice(0, 1) })

    await page.goto(`/walks/${one}`)
    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible({ timeout: 20_000 })

    await page.goto(`/walks/${empty}`)
    await expect(page.getByRole('heading', { name: '0 finds' })).toBeVisible({ timeout: 20_000 })
  })

  test('from 768 px the list sits beside the map, under the journal header', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds })
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(`/walks/${walkId}`)

    const list = page.getByRole('heading', { name: '3 finds' })
    await expect(list).toBeVisible({ timeout: 20_000 })
    const map = await mapCanvas(page).boundingBox()
    const heading = await list.boundingBox()
    const header = await page.getByRole('banner').boundingBox()
    const title = await page.getByRole('heading', { level: 1 }).boundingBox()
    expect(heading!.x).toBeGreaterThanOrEqual(map!.x + map!.width - 1)
    expect(header!.x).toBeGreaterThanOrEqual(map!.x + map!.width - 1)
    expect(title!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1)
    await expect(page.getByRole('radiogroup', { name: 'Map tools' })).toBeInViewport()
  })

  test('on a phone the map is above a fixed panel, and its DOM order is the keyboard order', async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds })
    await page.setViewportSize({ width: 360, height: 740 })

    await page.goto(`/walks/${walkId}`)

    const list = page.getByRole('heading', { name: '3 finds' })
    await expect(list).toBeVisible({ timeout: 20_000 })
    const map = await mapCanvas(page).boundingBox()
    const heading = await list.boundingBox()
    expect(heading!.y).toBeGreaterThanOrEqual(map!.y + map!.height - 1)

    const order = await page.evaluate(() => {
      const parts = [
        document.querySelector('header'),
        document.querySelector('h1'),
        document.querySelector('[role="radiogroup"]'),
        document.querySelector('.maplibregl-canvas'),
        [...document.querySelectorAll('h2')].find((h) => /finds?$/.test(h.textContent ?? '')),
      ]
      return parts.map((part, index) => {
        const next = parts[index + 1]
        if (!part || !next) return true
        return Boolean(part.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING)
      })
    })
    expect(order.every(Boolean)).toBe(true)
  })

  test('the attribution stays visible at 360 px, clear of the tools', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.setViewportSize({ width: 360, height: 740 })

    await page.goto(`/walks/${walkId}`)

    const attribution = page.locator('.maplibregl-ctrl-attrib')
    await expect(attribution).toBeVisible({ timeout: 20_000 })
    await expect(attribution).toBeInViewport()
    const a = await attribution.boundingBox()
    const t = await page.getByRole('radiogroup', { name: 'Map tools' }).boundingBox()
    const apart =
      a!.x + a!.width <= t!.x ||
      t!.x + t!.width <= a!.x ||
      a!.y + a!.height <= t!.y ||
      t!.y + t!.height <= a!.y
    expect(apart).toBe(true)
  })

  test('finds leave the Tab order and route points keep it', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds, route: sampleRoute })

    await page.goto(`/walks/${walkId}`)

    await expect(page.getByRole('button', { name: 'Iron gate', exact: true })).toHaveAttribute(
      'tabindex',
      '-1',
      {
        timeout: 20_000,
      },
    )
    await expect(page.getByRole('button', { name: 'Canal bridge', exact: true })).toHaveAttribute(
      'tabindex',
      '-1',
    )
    await expect(page.getByRole('button', { name: 'Point 1', exact: true })).not.toHaveAttribute(
      'tabindex',
      '-1',
    )
  })
})

test.describe('the tools of the Walk screen', () => {
  test('a walk opens in View with Route disabled, and Escape leaves Add find', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)

    await page.goto(`/walks/${walkId}`)

    await expect(tool(page, 'View')).toBeChecked({ timeout: 20_000 })
    await expect(tool(page, 'Route')).toBeDisabled()

    await tool(page, 'Add find').click()
    await expect(tool(page, 'Add find')).toBeChecked()
    await page.keyboard.press('Escape')
    await expect(tool(page, 'View')).toBeChecked()
  })

  test('Add find places a draft with its form, which Cancel removes', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })

    await mapCanvas(page).click({ position: { x: 120, y: 160 } })

    await expect(page.getByRole('button', { name: 'New find' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
    await expect(page.getByText('Add a note or a photo.')).toBeVisible()
    await expect(page.getByRole('heading', { name: '0 finds' })).toBeVisible()

    await page.getByRole('button', { name: 'Cancel' }).click()

    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)
  })

  test('a tap with a draft open moves the draft and keeps its note', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
    await mapCanvas(page).click({ position: { x: 120, y: 160 } })
    await page.getByLabel('Note').fill('Blue door')
    const marker = page.getByRole('button', { name: 'New find' })
    const before = await marker.boundingBox()

    await mapCanvas(page).click({ position: { x: 240, y: 50 } })

    await expect(marker).toHaveCount(1)
    await expect(async () => {
      const after = await marker.boundingBox()
      expect(after?.x).not.toBe(before?.x)
    }).toPass()
    await expect(page.getByLabel('Note')).toHaveValue('Blue door')
  })

  test('AC1: saving a draft turns it into a find in the list', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
    await mapCanvas(page).click({ position: { x: 120, y: 160 } })
    await expect(page.getByLabel('Note')).toBeFocused()
    await page.getByLabel('Note').fill('  Blue door  ')

    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible()
    await expect(page.getByRole('list').getByRole('button', { name: 'Blue door' })).toBeVisible()
    await expect(
      mapCanvas(page).locator('xpath=..').getByRole('button', { name: 'Blue door' }),
    ).toBeVisible()
    await expect(tool(page, 'Add find')).toBeChecked()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)
  })

  test('F4: after a failed save and Cancel, the next draft opens without the alert', async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.route(`**/api/walks/${walkId}/finds`, (route) => {
      if (route.request().method() === 'POST') return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
    await mapCanvas(page).click({ position: { x: 120, y: 160 } })
    await page.getByLabel('Note').fill('Blue door')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText("Couldn't save.")

    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await mapCanvas(page).click({ position: { x: 160, y: 200 } })

    await expect(page.getByRole('heading', { name: 'What did you find?' })).toBeVisible()
    await expect(page.getByText("Couldn't save.")).toHaveCount(0)
  })

  test('E3: a failed save keeps the draft and the note, and Try again saves', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    let failing = true
    await page.route(`**/api/walks/${walkId}/finds`, (route) => {
      if (route.request().method() === 'POST' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()
    await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
    await mapCanvas(page).click({ position: { x: 120, y: 160 } })
    await page.getByLabel('Note').fill('Blue door')

    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await expect(page.getByRole('alert')).toContainText(
      "Couldn't save. Your changes are still here.",
    )
    await expect(page.getByLabel('Note')).toHaveValue('Blue door')
    await expect(page.getByRole('button', { name: 'New find' })).toBeVisible()

    failing = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)
  })
})

const seed = async (page: Page) => {
  await signUp(page)
  const walkId = await createWalk(page)
  await page.goto(`/walks/${walkId}`)
  await expect(mapCanvas(page)).toBeVisible({ timeout: 20_000 })
  await createFind(page, walkId, { lat: 45, lng: -30, note: 'Iron gate\nwith a second line' })
  await createFind(page, walkId, { lat: 40, lng: 40, note: 'Canal bridge' })
  await page.reload()
  await expect(page.getByRole('heading', { name: '2 finds' })).toBeVisible({ timeout: 20_000 })
}
const heading = (page: Page) => page.getByRole('heading', { name: 'Iron gate', level: 2 })

test.describe('AC3: a find opens from its marker or its row', () => {
  test('tapping a marker opens the find with its whole note', async ({ page }) => {
    await seed(page)
    await expect(heading(page)).toHaveCount(0)

    await mapCanvas(page).locator('xpath=..').getByRole('button', { name: 'Iron gate' }).click()

    await expect(heading(page)).toBeVisible()
    await expect(page.getByText('with a second line')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Iron gate' }).first()).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('list').getByRole('button', { name: 'Iron gate' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  test('a row opens its find with Enter and another row switches it', async ({ page }) => {
    await seed(page)
    const row = (name: string) => page.getByRole('list').getByRole('button', { name })

    await row('Canal bridge').focus()
    await page.keyboard.press('Enter')

    await expect(page.getByRole('heading', { name: 'Canal bridge', level: 2 })).toBeVisible()
    await expect(row('Canal bridge')).toHaveAttribute('aria-current', 'true')

    await row('Iron gate').click()

    await expect(heading(page)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Canal bridge', level: 2 })).toHaveCount(0)
    await expect(row('Canal bridge')).not.toHaveAttribute('aria-current', 'true')
  })

  test('opening a find closes a draft', async ({ page }) => {
    await seed(page)
    await tool(page, 'Add find').click()
    await mapCanvas(page).click({ position: { x: 50, y: 60 } })
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toBeVisible()

    await page.getByRole('list').getByRole('button', { name: 'Iron gate' }).click()

    await expect(heading(page)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)
  })
})

test.describe('D1/D4: editing an open find', () => {
  test('Edit saves a new note, Cancel keeps the old one, a failure keeps the draft', async ({
    page,
  }) => {
    await seed(page)
    let failing = true
    await page.route('**/api/walks/*/finds/*', (route) => {
      if (route.request().method() === 'PATCH' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.getByRole('list').getByRole('button', { name: 'Iron gate' }).click()

    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toBeVisible()
    await expect(page.getByLabel('Note')).toHaveValue('Iron gate\nwith a second line')
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(page.getByText('with a second line')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Note').fill('Iron gate, rusted')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText("Couldn't save.")
    await expect(page.getByLabel('Note')).toHaveValue('Iron gate, rusted')

    failing = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('heading', { name: 'What did you find?' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Iron gate, rusted', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '2 finds' })).toBeVisible()
  })
})

test.describe('F4: a failed edit does not leak into the next Edit', () => {
  test('after a failed edit and Cancel, Edit opens without the alert', async ({ page }) => {
    await seed(page)
    await page.route('**/api/walks/*/finds/*', (route) => {
      if (route.request().method() === 'PATCH') return route.fulfill({ status: 500 })
      return route.continue()
    })
    await page.getByRole('list').getByRole('button', { name: 'Iron gate' }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Note').fill('Iron gate, rusted')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText("Couldn't save.")

    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()

    await expect(page.getByRole('heading', { name: 'What did you find?' })).toBeVisible()
    await expect(page.getByText("Couldn't save.")).toHaveCount(0)
  })
})

test.describe('D6/E5: deleting an open find', () => {
  test('a failure keeps the dialog open, a 404 counts as deleted, Cancel keeps the find', async ({
    page,
  }) => {
    await seed(page)
    let mode: 'fail' | 'gone' = 'fail'
    await page.route('**/api/walks/*/finds/*', (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      return route.fulfill({ status: mode === 'fail' ? 500 : 404 })
    })
    const row = page.getByRole('list').getByRole('button', { name: 'Iron gate' })
    await row.click()

    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByRole('alertdialog')).toContainText('Delete this find?')
    await expect(page.getByRole('alertdialog')).toContainText("This can't be undone.")
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(heading(page)).toBeVisible()
    await expect(page.getByRole('heading', { name: '2 finds' })).toBeVisible()

    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('button', { name: 'Delete find', exact: true }).click()
    await expect(page.getByRole('alertdialog')).toContainText(
      "Couldn't delete the find. Try again.",
    )
    await expect(
      page.getByRole('heading', { name: 'Iron gate', level: 2, includeHidden: true }),
    ).toBeAttached()

    mode = 'gone'
    await page.getByRole('button', { name: 'Delete find', exact: true }).click()

    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(heading(page)).toHaveCount(0)
    await expect(row).toHaveCount(0)
    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible()
  })

  test('a confirmed delete removes the find for good', async ({ page }) => {
    await seed(page)
    await page.getByRole('list').getByRole('button', { name: 'Iron gate' }).click()

    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('button', { name: 'Delete find', exact: true }).click()

    await expect(heading(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: '1 find' })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByRole('list').getByRole('button', { name: 'Iron gate' })).toHaveCount(0)
  })
})

const titleField = (page: Page) => page.getByLabel('Title')
const dateField = (page: Page) => page.getByLabel('Date')

const patches = (page: Page, walkId: string) => {
  const sent: unknown[] = []
  page.on('request', (request) => {
    if (
      request.method() === 'PATCH' &&
      new URL(request.url()).pathname === `/api/walks/${walkId}`
    ) {
      sent.push(request.postDataJSON())
    }
  })
  return sent
}

const markerOf = (page: Page, name: string) =>
  mapCanvas(page).locator('xpath=..').getByRole('button', { name })

const dragRight = async (page: Page, marker: Locator) => {
  const box = (await marker.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + i * 10, y + i * 6)
  await page.mouse.up()
  return box
}

const ironGateOnServer = async (page: Page) => {
  const walkId = page.url().split('/').pop()!
  const response = await page.request.get(`/api/walks/${walkId}`)
  const walk: { finds: { note: string | null; lat: number; lng: number }[] } = await response.json()
  return walk.finds.find(({ note }) => note?.startsWith('Iron gate'))!
}

test.describe('AC4/D7/E4/E9: moving a find by dragging it', () => {
  test('E9: in View a drag on a find pans the map and the find stays where it was', async ({
    page,
  }) => {
    await seed(page)
    const sent: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'PATCH') sent.push(request.url())
    })
    const before = await ironGateOnServer(page)
    const marker = markerOf(page, 'Iron gate')

    const box = await dragRight(page, marker)

    await expect.poll(async () => (await marker.boundingBox())!.x - box.x).toBeGreaterThan(40)
    await page.waitForTimeout(500)

    expect(sent).toHaveLength(0)
    expect(await ironGateOnServer(page)).toEqual(before)
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0)
  })

  test('E9: in View a fast drag on a find pans the map without opening the find', async ({
    page,
  }) => {
    await seed(page)
    const marker = markerOf(page, 'Iron gate')
    const box = (await marker.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2

    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 80, y + 50)
    await page.mouse.up()

    await expect.poll(async () => (await marker.boundingBox())!.x - box.x).toBeGreaterThan(40)
    await page.waitForTimeout(300)
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0)
  })

  test('AC4/D7: in Add find a drag moves the find and saves its position', async ({ page }) => {
    await seed(page)
    const before = await ironGateOnServer(page)
    await tool(page, 'Add find').click()
    const marker = markerOf(page, 'Iron gate')

    const box = await dragRight(page, marker)

    await expect.poll(async () => (await marker.boundingBox())!.x - box.x).toBeGreaterThan(40)
    await expect.poll(async () => (await ironGateOnServer(page)).lng).toBeGreaterThan(before.lng)
    await expect(page.getByText("Couldn't save.")).toHaveCount(0)
  })

  test('E4: a failed move puts the find back, and Try again moves it', async ({ page }) => {
    await seed(page)
    let failing = true
    await page.route('**/api/walks/*/finds/*', (route) => {
      if (route.request().method() !== 'PATCH' || !failing) return route.continue()
      return route.fulfill({ status: 500 })
    })
    await tool(page, 'Add find').click()
    const marker = markerOf(page, 'Iron gate')

    const box = await dragRight(page, marker)

    const alert = page.getByRole('alert').filter({ hasText: "Couldn't save." })
    await expect(alert).toBeVisible()
    await expect.poll(async () => Math.abs((await marker.boundingBox())!.x - box.x)).toBeLessThan(2)

    failing = false
    await alert.getByRole('button', { name: 'Try again' }).click()

    await expect(alert).toHaveCount(0)
    await expect.poll(async () => (await marker.boundingBox())!.x - box.x).toBeGreaterThan(40)
  })
})

test.describe('AC2: the title and the date are edited in place', () => {
  test('a title saved with Enter and a date saved on blur survive a reload', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })

    let patchesOk = 0
    page.on('response', (response) => {
      if (response.request().method() === 'PATCH' && response.ok()) patchesOk += 1
    })

    await titleField(page).fill('  Dusk on the hill  ')
    await titleField(page).press('Enter')
    await expect(page).toHaveTitle('Dusk on the hill · Wandr')
    await dateField(page).fill('2026-10-05')
    await dateField(page).blur()
    await expect.poll(() => patchesOk).toBe(2)

    await page.reload()

    await expect(page.getByRole('heading', { name: 'Dusk on the hill', level: 1 })).toBeAttached({
      timeout: 20_000,
    })
    await expect(titleField(page)).toHaveValue('Dusk on the hill')
    await expect(dateField(page)).toHaveValue('2026-10-05')
  })

  test('typing in the date input alone sends nothing', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(dateField(page)).toBeVisible({ timeout: 20_000 })
    const sent = patches(page, walkId)

    await dateField(page).focus()
    await dateField(page).fill('2026-10-05')
    await page.waitForTimeout(500)

    expect(sent).toHaveLength(0)

    await dateField(page).blur()
    await expect.poll(() => sent).toEqual([{ date: '2026-10-05' }])
  })

  test('an unchanged value sends nothing and a save sends only what changed', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    const sent = patches(page, walkId)

    await titleField(page).focus()
    await titleField(page).press('Enter')
    await dateField(page).focus()
    await dateField(page).blur()
    expect(sent).toHaveLength(0)

    await titleField(page).fill('Evening')
    await titleField(page).press('Enter')
    await expect.poll(() => sent).toEqual([{ title: 'Evening' }])
  })

  test('Escape puts the saved value back and keeps the tool', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    const addFind = tool(page, 'Add find')
    await addFind.click()
    const sent = patches(page, walkId)

    await titleField(page).fill('')
    await titleField(page).press('Tab')
    await expect(page.getByText('Give your walk a name.')).toBeVisible()
    await titleField(page).focus()
    await titleField(page).press('Escape')

    await expect(titleField(page)).toHaveValue('Morning at the park')
    await expect(page.getByText('Give your walk a name.')).toHaveCount(0)
    await expect(addFind).toBeChecked()
    expect(sent).toHaveLength(0)
  })

  test('an empty title or date shows its message and is not sent', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    const sent = patches(page, walkId)

    await titleField(page).fill('   ')
    await titleField(page).press('Enter')
    await expect(page.getByText('Give your walk a name.')).toBeVisible()
    await dateField(page).fill('')
    await dateField(page).blur()
    await expect(page.getByText('Pick the day of the walk.')).toBeVisible()

    expect(sent).toHaveLength(0)
    await expect(titleField(page)).toHaveValue('   ')
  })

  test('a failed save keeps the text, and Try again sends every valid unsaved field', async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    let failing = true
    await page.route(`**/api/walks/${walkId}`, (route) => {
      if (route.request().method() === 'PATCH' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })

    await dateField(page).fill('2026-10-05')
    await titleField(page).fill('Dusk on the hill')
    await titleField(page).press('Enter')

    await expect(page.getByRole('alert')).toContainText(
      "Couldn't save. Your changes are still here.",
    )
    await expect(titleField(page)).toHaveValue('Dusk on the hill')
    await expect(dateField(page)).toHaveValue('2026-10-05')

    failing = false
    const sent = patches(page, walkId)
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect
      .poll(() => Object.assign({}, ...sent))
      .toEqual({ title: 'Dusk on the hill', date: '2026-10-05' })
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page).toHaveTitle('Dusk on the hill · Wandr')
  })

  test('a walk deleted elsewhere shows Not found on save', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await deleteWalkOnServer(page, walkId)

    await titleField(page).fill('Too late')
    await titleField(page).press('Enter')

    await expect(notFoundHeading(page)).toBeVisible({ timeout: 20_000 })
  })
})

const deleteButton = (page: Page) => page.getByRole('button', { name: 'Delete walk' })

const journalHeading = (page: Page) => page.getByRole('heading', { name: 'Journal', level: 1 })

test.describe('AC3: a walk is deleted after a confirmation', () => {
  test('the dialog names the walk, opens on Cancel, and Cancel and Escape keep the walk', async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page, { title: 'Laureles at dawn' })
    await page.goto(`/walks/${walkId}`)
    await tool(page, 'Add find').click()

    await deleteButton(page).click()

    const dialog = page.getByRole('alertdialog', { name: 'Delete “Laureles at dawn”?' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(
      "Its finds, photos and route go with it. This can't be undone.",
    )
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(deleteButton(page)).toBeFocused()
    await expect(tool(page, 'Add find')).toBeChecked()

    await deleteButton(page).click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(deleteButton(page)).toBeFocused()
    await expect(tool(page, 'Add find')).toBeChecked()
    await expect(titleField(page)).toHaveValue('Laureles at dawn')
  })

  test('Delete walk lands on the journal without asking for the walk again', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page, { title: 'Laureles at dawn' })
    await page.goto('/')
    await expect(journalHeading(page)).toBeVisible()
    await navigateInApp(page, `/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    const gets = countGets(page, walkId)
    const deletes: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'DELETE') deletes.push(request.url())
    })
    await deleteButton(page).click()

    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete walk', exact: true })
      .click()

    await expect(journalHeading(page)).toBeVisible()
    await expect(page).toHaveURL('/')
    await page.waitForTimeout(500)
    expect(deletes).toHaveLength(1)
    expect(gets).toHaveLength(0)
    await expect(notFoundHeading(page)).toHaveCount(0)

    await page.goBack()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { name: 'Laureles at dawn' })).toHaveCount(0)

    await navigateInApp(page, `/walks/${walkId}`)
    await expectNotFoundPage(page)
    expect(gets).toHaveLength(1)
  })

  test("the deleted walk's address shows Not found", async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await deleteButton(page).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete walk', exact: true })
      .click()
    await expect(page).toHaveURL('/')

    await page.goto(`/walks/${walkId}`)

    await expectNotFoundPage(page)
  })

  test('while deleting, the button is disabled with a spinner', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    const held: Route[] = []
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await page.route(`**/api/walks/${walkId}`, (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      held.push(route)
    })
    await deleteButton(page).click()
    const confirm = page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete walk', exact: true })

    await confirm.click()

    await expect(confirm).toBeDisabled()
    await expect(confirm).toHaveAttribute('aria-busy', 'true')
    await expect.poll(() => held.length).toBe(1)
    await Promise.all(held.map((route) => route.continue()))
    await expect(page).toHaveURL('/')
  })

  test('a walk already gone counts as deleted', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await page.route(`**/api/walks/${walkId}`, (route) => {
      if (route.request().method() === 'DELETE') return route.fulfill({ status: 404 })
      return route.continue()
    })
    await deleteButton(page).click()

    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete walk', exact: true })
      .click()

    await expect(page).toHaveURL('/')
  })

  test('a failure stays in the dialog and can be tried again', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    let failing = true
    await page.route(`**/api/walks/${walkId}`, (route) => {
      if (route.request().method() === 'DELETE' && failing) return route.fulfill({ status: 500 })
      return route.continue()
    })
    await deleteButton(page).click()
    const dialog = page.getByRole('alertdialog')
    const confirm = dialog.getByRole('button', { name: 'Delete walk', exact: true })

    await confirm.click()

    await expect(dialog.getByRole('alert')).toHaveText("Couldn't delete the walk. Try again.")
    await expect(confirm).toBeEnabled()
    await expect(page).toHaveURL(`/walks/${walkId}`)

    failing = false
    await confirm.click()
    await expect(page).toHaveURL('/')
  })

  test('offline, the dialog says so', async ({ page, context }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await deleteButton(page).click()
    await context.setOffline(true)

    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete walk', exact: true })
      .click()

    await expect(page.getByRole('alertdialog').getByRole('alert')).toHaveText(
      "You're offline. Connect and try again.",
    )
    await context.setOffline(false)
  })
})

const PASSWORD = 'a-long-test-password'

const signInAgain = async (page: Page, email: string, password: string) => {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test.describe('Session: a session that expires mid-visit', () => {
  test('an edit after the cookies are gone lands on Sign in, and signing in returns to the walk', async ({
    page,
    context,
  }) => {
    const email = await signUp(page)
    const walkId = await createWalk(page, { title: 'Laureles at dawn' })
    await page.goto(`/walks/${walkId}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await context.clearCookies()

    await titleField(page).fill('Too late')
    await titleField(page).press('Enter')

    await expect(page).toHaveURL(`/sign-in?redirect=%2Fwalks%2F${walkId}`)
    await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible()

    await signInAgain(page, email, PASSWORD)

    await expect(page).toHaveURL(`/walks/${walkId}`)
    await expect(titleField(page)).toHaveValue('Laureles at dawn', { timeout: 20_000 })
  })

  test('loading another walk after the cookies are gone lands on Sign in too', async ({
    page,
    context,
  }) => {
    const email = await signUp(page)
    const first = await createWalk(page)
    const second = await createWalk(page, { title: 'Hill path' })
    await page.goto(`/walks/${first}`)
    await expect(titleField(page)).toBeVisible({ timeout: 20_000 })
    await context.clearCookies()

    await navigateInApp(page, `/walks/${second}`)

    await expect(page).toHaveURL(`/sign-in?redirect=%2Fwalks%2F${second}`)

    await signInAgain(page, email, PASSWORD)

    await expect(page).toHaveURL(`/walks/${second}`)
    await expect(titleField(page)).toHaveValue('Hill path', { timeout: 20_000 })
  })

  test('a wrong password on Sign in still says so and keeps the form', async ({
    page,
    context,
  }) => {
    const email = await signUp(page)
    await page.goto('/')
    await expect(journalHeading(page)).toBeVisible()
    await context.clearCookies()
    await page.goto('/sign-in')

    await signInAgain(page, email, 'not-the-password')

    await expect(page.getByRole('alert')).toHaveText("That email and password don't match.")
    await expect(page.getByLabel('Email')).toHaveValue(email)
    await expect(page).toHaveURL('/sign-in')
  })
})

const ERROR_SCREEN_TIMEOUT = 20_000

const nameOfFocused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement
    if (!element) return ''
    const label = element.getAttribute('aria-label')
    if (label) return label
    if (element instanceof HTMLInputElement) return element.labels?.[0]?.textContent ?? ''
    return element.textContent?.trim() ?? ''
  })

const horizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('AC6: every state of both screens', () => {
  test('a walk that fails to load says so under the journal header', async ({ page }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await page.route(`**/api/walks/${walkId}`, (route) => route.fulfill({ status: 500 }))

    await page.goto(`/walks/${walkId}`)

    await expect(
      page.getByRole('heading', { name: "This page didn't load.", level: 1 }),
    ).toBeVisible({ timeout: ERROR_SCREEN_TIMEOUT })
    const header = page.getByRole('banner')
    await expect(header.getByRole('link', { name: 'Journal' })).toBeVisible()
    await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
    await expect(header).not.toContainText('Wandr')
  })

  test('at 360 × 740 neither screen scrolls sideways and everything can be reached', async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds })
    await page.setViewportSize({ width: 360, height: 740 })

    await page.goto('/walks/new')
    await expect(page.getByRole('heading', { name: 'New walk', level: 1 })).toBeVisible()
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
    await expect(page.getByRole('button', { name: 'Save' })).toBeInViewport()

    await page.goto(`/walks/${walkId}`)
    await expect(page.getByRole('heading', { name: '3 finds' })).toBeVisible({ timeout: 20_000 })
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
    await expect(page.getByRole('radiogroup', { name: 'Map tools' })).toBeInViewport()
    await expect(titleField(page)).toBeInViewport()
    await expect(dateField(page)).toBeInViewport()
    await deleteButton(page).scrollIntoViewIfNeeded()
    await expect(deleteButton(page)).toBeInViewport()
    const documentScrolls = await page.evaluate(
      () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
    )
    expect(documentScrolls).toBeLessThanOrEqual(0)

    for (const target of [
      titleField(page),
      dateField(page),
      deleteButton(page),
      tool(page, 'View'),
      tool(page, 'Add find'),
    ]) {
      const box = (await target.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.width).toBeGreaterThanOrEqual(44)
    }

    await deleteButton(page).click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toBeInViewport({ ratio: 1 })
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
    const confirm = (await dialog.getByRole('button', { name: 'Delete walk' }).boundingBox())!
    const cancel = (await dialog.getByRole('button', { name: 'Cancel' }).boundingBox())!
    expect(confirm.y).toBeLessThan(cancel.y)
  })

  test("the keyboard follows the screen's order, from the header to Delete walk", async ({
    page,
  }) => {
    await signUp(page)
    const walkId = await createWalk(page)
    await addToWalkResponse(page, walkId, { finds: sampleFinds, route: sampleRoute })
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(`/walks/${walkId}`)
    await expect(page.getByRole('heading', { name: '3 finds' })).toBeVisible({ timeout: 20_000 })

    const visited: string[] = []
    for (let step = 0; step < 20 && visited.at(-1) !== 'Delete walk'; step += 1) {
      await page.keyboard.press('Tab')
      visited.push(await nameOfFocused(page))
    }

    const order = ['Sign out', 'Title', 'Date', 'View', 'Point 1', 'Delete walk']
    const positions = order.map((name) => visited.indexOf(name))
    expect(
      positions.every((position) => position >= 0),
      visited.join(' > '),
    ).toBe(true)
    expect(positions, visited.join(' > ')).toEqual(positions.toSorted((a, b) => a - b))
    expect(visited).not.toContain('Iron gate')
  })
})

const screensOf = async (page: Page, walkId: string) => {
  const screens: [string, () => Promise<void>][] = [
    [
      'New walk',
      async () => {
        await page.goto('/walks/new')
        await expect(page.getByRole('heading', { name: 'New walk', level: 1 })).toBeVisible()
      },
    ],
    [
      'Walk',
      async () => {
        await page.goto(`/walks/${walkId}`)
        await expect(page.getByRole('heading', { name: '3 finds' })).toBeVisible({
          timeout: 20_000,
        })
        await expect(page.locator('.maplibregl-canvas')).toBeVisible()
      },
    ],
    [
      'the dialog',
      async () => {
        await page.goto(`/walks/${walkId}`)
        await expect(page.getByRole('heading', { name: '3 finds' })).toBeVisible({
          timeout: 20_000,
        })
        await deleteButton(page).click()
        const dialog = page.getByRole('alertdialog')
        await expect(dialog).toBeVisible()
        const waitForFadeInSoAxeReadsFinalColors = () =>
          dialog.evaluate((element) =>
            Promise.all(
              [element, ...document.querySelectorAll('[data-slot="alert-dialog-overlay"]')].flatMap(
                (node) => node.getAnimations().map((animation) => animation.finished),
              ),
            ),
          )
        await waitForFadeInSoAxeReadsFinalColors()
      },
    ],
    [
      'Not found',
      async () => {
        await page.goto(`/walks/${crypto.randomUUID()}`)
        await expect(notFoundHeading(page)).toBeVisible({ timeout: 20_000 })
      },
    ],
  ]
  return screens
}

test('AC6: axe passes on New walk, Walk, the dialog and Not found, in light and dark', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await signUp(page)
  const walkId = await createWalk(page)
  await addToWalkResponse(page, walkId, { finds: sampleFinds, route: sampleRoute })
  await page.setViewportSize({ width: 360, height: 740 })

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const [name, open] of await screensOf(page, walkId)) {
      await open()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations, `${name} in ${colorScheme}`).toEqual([])
    }
  }
})

const formHeading = (page: Page) => page.getByRole('heading', { name: 'What did you find?' })
const row = (page: Page, name: string) => page.getByRole('list').getByRole('button', { name })

test.describe('AC6/D8/D9/E8/E10: Escape and tool changes leave layer by layer', () => {
  test('E8: Escape in the note removes the draft and keeps the tool, a second one returns to View', async ({
    page,
  }) => {
    await seed(page)
    await tool(page, 'Add find').click()
    await mapCanvas(page).click({ position: { x: 50, y: 60 } })
    await page.getByLabel('Note').fill('Blue door')

    await page.getByLabel('Note').press('Escape')

    await expect(formHeading(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)
    await expect(tool(page, 'Add find')).toBeChecked()

    await page.keyboard.press('Escape')
    await expect(tool(page, 'View')).toBeChecked()
  })

  test('D9: Escape closes an open find and returns focus to its row, a second one returns to View', async ({
    page,
  }) => {
    await seed(page)
    await tool(page, 'Add find').click()
    await row(page, 'Iron gate').focus()
    await page.keyboard.press('Enter')
    await expect(heading(page)).toBeVisible()

    await page.keyboard.press('Escape')

    await expect(heading(page)).toHaveCount(0)
    await expect(row(page, 'Iron gate')).toBeFocused()
    await expect(tool(page, 'Add find')).toBeChecked()

    await page.keyboard.press('Escape')
    await expect(tool(page, 'View')).toBeChecked()
  })

  test('D9: Escape in the edit form goes back to the find, then closes it', async ({ page }) => {
    await seed(page)
    await tool(page, 'Add find').click()
    await row(page, 'Iron gate').click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Note').fill('Changed')

    await page.getByLabel('Note').press('Escape')

    await expect(formHeading(page)).toHaveCount(0)
    await expect(heading(page)).toBeVisible()
    await expect(page.getByText('with a second line')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeFocused()
    await expect(tool(page, 'Add find')).toBeChecked()

    await page.keyboard.press('Escape')
    await expect(heading(page)).toHaveCount(0)
    await expect(tool(page, 'Add find')).toBeChecked()
  })

  test('E10: switching tool or opening a find discards a draft with a note and sends nothing', async ({
    page,
  }) => {
    await seed(page)
    const posts: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().includes('/finds')) {
        posts.push(request.url())
      }
    })
    await tool(page, 'Add find').click()
    await mapCanvas(page).click({ position: { x: 50, y: 60 } })
    await page.getByLabel('Note').fill('Blue door')

    await tool(page, 'View').click()

    await expect(formHeading(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)

    await tool(page, 'Add find').click()
    await mapCanvas(page).click({ position: { x: 50, y: 60 } })
    await page.getByLabel('Note').fill('Red door')
    await row(page, 'Canal bridge').click()

    await expect(formHeading(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New find' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Canal bridge', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '2 finds' })).toBeVisible()
    expect(posts).toHaveLength(0)
  })
})
