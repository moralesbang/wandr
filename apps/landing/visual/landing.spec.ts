import { expect, test } from '@playwright/test'

for (const { locale, path } of [
  { locale: 'en', path: '/' },
  { locale: 'es', path: '/es/' },
]) {
  test(`the landing in ${locale} looks as designed`, async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 1
      Math.random = () => {
        seed = (seed * 16_807) % 2_147_483_647
        return (seed - 1) / 2_147_483_646
      }
    })
    await page.goto(path)
    await page.evaluate(async () => {
      const images = [...document.images]
      for (const image of images) image.loading = 'eager'
      await Promise.all([document.fonts.ready, ...images.map((image) => image.decode())])
    })

    await expect(page).toHaveScreenshot(`landing-${locale}.png`, {
      fullPage: true,
      mask: [page.locator('[data-hero-film]')],
    })
  })
}
