import { expect, test, type Page, type Route } from '@playwright/test'
import { signUp } from './support/accounts'
import { createWalk } from './support/walks'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWNgME4DAADQAJoCZwFqAAAAAElFTkSuQmCC',
  'base64',
)

const heic = Buffer.concat([
  Buffer.from([0, 0, 0, 24]),
  Buffer.from('ftypheic'),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from('mif1heic'),
])

const photo = { name: 'blue-door.png', mimeType: 'image/png', buffer: png }
const note = (page: Page) => page.getByRole('textbox', { name: 'Note' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const image = (page: Page) => page.getByRole('img', { name: 'Find photo' })

const startDraft = async (page: Page) => {
  await signUp(page)
  const walkId = await createWalk(page)
  await page.goto(`/walks/${walkId}`)
  await page.getByRole('radio', { name: 'Add find' }).click()
  const canvas = page.locator('.maplibregl-canvas')
  await expect(canvas).toBeVisible({ timeout: 20_000 })
  await canvas.click({ position: { x: 120, y: 160 } })
  return walkId
}

const choosePhoto = async (page: Page, action = 'Add photo', file = photo) => {
  const picker = page.waitForEvent('filechooser')
  await button(page, action).click()
  await (await picker).setFiles(file)
}

test('a photo-only find shows the display photo and can replace or remove it after adding a note', async ({
  page,
}) => {
  await startDraft(page)
  await expect(page.getByText('JPEG, PNG or WebP, up to 10 MB.')).toBeVisible()
  await choosePhoto(page)
  await expect(button(page, 'Save')).toBeEnabled()

  await button(page, 'Save').click()

  const row = page.getByRole('list').getByRole('button', { name: 'Photo' })
  await expect(row).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Photo', exact: true })).toBeVisible()
  await expect(image(page)).toHaveAttribute('src', /^\/api\/photos\/[\da-f-]+\?size=display$/)
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)
  await expect(image(page)).toHaveCSS('object-fit', 'contain')
  await expect(button(page, 'Remove')).toBeDisabled()
  await expect(page.getByText('A find needs a note or a photo.')).toBeVisible()

  const firstAddress = await image(page).getAttribute('src')
  await choosePhoto(page, 'Replace')
  await expect(image(page)).toBeVisible()
  await expect(image(page)).not.toHaveAttribute('src', firstAddress ?? '')
  await expect(image(page)).toHaveAttribute('src', /^\/api\/photos\/[\da-f-]+\?size=display$/)
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)

  await button(page, 'Edit').click()
  await note(page).fill('Blue door')
  await button(page, 'Save').click()
  await expect(button(page, 'Remove')).toBeEnabled()
  await button(page, 'Edit').click()
  await note(page).fill('   ')
  await expect(button(page, 'Remove')).toBeDisabled()
  await expect(page.getByText('A find needs a note or a photo.')).toBeVisible()
  await button(page, 'Cancel').click()

  await button(page, 'Remove').click()
  await expect(image(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Blue door', exact: true })).toBeVisible()
  await expect(page.getByRole('list').getByRole('button', { name: 'Blue door Note' })).toBeVisible()

  await choosePhoto(page)
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)
  await expect(
    page.getByRole('list').getByRole('button', { name: 'Blue door Note and photo' }),
  ).toBeVisible()
})

test('an invalid size or type keeps the note and sends no photo request', async ({ page }) => {
  const walkId = await startDraft(page)
  const uploads: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === `/api/walks/${walkId}/finds/photo`)
      uploads.push(request.url())
  })
  await note(page).fill('Blue door')
  await choosePhoto(page, 'Add photo', { ...photo, buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })

  await expect(page.getByRole('alert')).toContainText('This photo is over 10 MB.')
  await expect(note(page)).toHaveValue('Blue door')
  await choosePhoto(page, 'Add photo', { ...photo, buffer: Buffer.from('GIF89a') })

  await expect(page.getByRole('alert')).toContainText('Use a JPEG, PNG or WebP photo.')
  await expect(note(page)).toHaveValue('Blue door')
  expect(uploads).toHaveLength(0)
})

test('a failed upload can be retried and note edits made during upload survive', async ({
  page,
}) => {
  const walkId = await startDraft(page)
  const pending: Route[] = []
  await page.route(`**/api/walks/${walkId}/finds/photo`, (route) => {
    pending.push(route)
  })
  await note(page).fill('Blue door')
  await choosePhoto(page)
  await button(page, 'Save').click()

  await expect(page.getByText('Uploading…', { exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Selected photo' })).toBeVisible()
  await expect(note(page)).toBeEditable()
  await note(page).fill('Blue door with a number')
  await expect.poll(() => pending.length).toBe(1)
  await pending[0]!.fulfill({ status: 500 })

  await expect(page.getByRole('alert')).toContainText("The photo didn't upload.")
  await expect(note(page)).toHaveValue('Blue door with a number')
  await button(page, 'Try again').click()

  await expect(page.getByText('Uploading…', { exact: true })).toBeVisible()
  await note(page).fill('Blue door with number 42')
  await expect.poll(() => pending.length).toBe(2)
  await pending[1]!.continue()

  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)
  await expect(note(page)).toHaveValue('Blue door with number 42')
  await button(page, 'Save').click()
  await expect(
    page.getByRole('heading', { name: 'Blue door with number 42', exact: true }),
  ).toBeVisible()
})

test('a failed remove keeps the photo and Try again repeats the remove', async ({ page }) => {
  await startDraft(page)
  await note(page).fill('Blue door')
  await choosePhoto(page)
  await button(page, 'Save').click()
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)

  let failNext = true
  await page.route('**/api/walks/*/finds/*/photo', (route) => {
    if (route.request().method() !== 'DELETE') return route.continue()
    if (failNext) {
      failNext = false
      return route.fulfill({ status: 500 })
    }
    return route.continue()
  })
  await button(page, 'Remove').click()

  await expect(page.getByRole('alert')).toContainText("Couldn't save. Your changes are still here.")
  await expect(image(page)).toBeVisible()
  await button(page, 'Try again').click()

  await expect(image(page)).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('a failed replace keeps the old photo and Try again repeats the replace', async ({ page }) => {
  await startDraft(page)
  await note(page).fill('Blue door')
  await choosePhoto(page)
  await button(page, 'Save').click()
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)
  const oldAddress = await image(page).getAttribute('src')

  let failNext = true
  await page.route('**/api/walks/*/finds/*/photo', (route) => {
    if (route.request().method() !== 'PUT') return route.continue()
    if (failNext) {
      failNext = false
      return route.fulfill({ status: 500 })
    }
    return route.continue()
  })
  await choosePhoto(page, 'Replace')

  await expect(page.getByRole('alert')).toContainText("The photo didn't upload.")
  await expect(image(page)).toHaveAttribute('src', oldAddress ?? '')
  await button(page, 'Try again').click()

  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(image(page)).not.toHaveAttribute('src', oldAddress ?? '')
  await expect(image(page)).toHaveJSProperty('naturalWidth', 1)
})

test('the picker accepts only JPEG, PNG or WebP', async ({ page }) => {
  await startDraft(page)
  await expect(page.getByLabel('Photo', { exact: true })).toHaveAttribute(
    'accept',
    'image/jpeg,image/png,image/webp',
  )
})

test('a HEIC photo this browser cannot decode shows the type message and sends no request', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { sawLoading: boolean }
    w.sawLoading = false
    new MutationObserver(() => {
      if (document.querySelector('[role="status"][aria-label="Loading"]')) w.sawLoading = true
    }).observe(document, { childList: true, subtree: true, attributes: true })
  })
  const walkId = await startDraft(page)
  const uploads: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === `/api/walks/${walkId}/finds/photo`)
      uploads.push(request.url())
  })
  await note(page).fill('Blue door')
  await choosePhoto(page, 'Add photo', { name: 'door.heic', mimeType: 'image/heic', buffer: heic })

  await expect(page.getByRole('alert')).toContainText('Use a JPEG, PNG or WebP photo.')
  await expect(page.getByText('Preparing photo…')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { sawLoading: boolean }).sawLoading)).toBe(
    true,
  )
  await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(0)
  await expect(note(page)).toHaveValue('Blue door')
  expect(uploads).toHaveLength(0)
})

test('a closed file chooser changes nothing and sends no request', async ({ page }) => {
  const walkId = await startDraft(page)
  const uploads: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === `/api/walks/${walkId}/finds/photo`)
      uploads.push(request.url())
  })
  await note(page).fill('Blue door')
  const picker = page.waitForEvent('filechooser')
  await button(page, 'Add photo').click()
  await (await picker).setFiles([])

  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Selected photo' })).toHaveCount(0)
  await expect(button(page, 'Add photo')).toBeVisible()
  await expect(note(page)).toHaveValue('Blue door')
  expect(uploads).toHaveLength(0)
})

test('closing the find form with a photo picked uploads nothing and creates no find', async ({
  page,
}) => {
  const walkId = await startDraft(page)
  const requests: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() !== 'GET' && pathname.startsWith(`/api/walks/${walkId}/finds`))
      requests.push(`${request.method()} ${pathname}`)
  })
  await choosePhoto(page)
  await expect(page.getByRole('img', { name: 'Selected photo' })).toBeVisible()
  await button(page, 'Cancel').click()

  await expect(note(page)).toHaveCount(0)
  await expect(page.getByRole('list').getByRole('button', { name: 'Photo' })).toHaveCount(0)
  expect(requests).toHaveLength(0)
})

test('a server 400 on the photo shows the upload-failed state and keeps the note', async ({
  page,
}) => {
  const walkId = await startDraft(page)
  await page.route(`**/api/walks/${walkId}/finds/photo`, (route) =>
    route.fulfill({ status: 400, contentType: 'application/json', body: '{}' }),
  )
  await note(page).fill('Blue door')
  await choosePhoto(page)
  await button(page, 'Save').click()

  await expect(page.getByRole('alert')).toContainText("The photo didn't upload.")
  await expect(button(page, 'Try again')).toBeVisible()
  await expect(note(page)).toHaveValue('Blue door')
})
