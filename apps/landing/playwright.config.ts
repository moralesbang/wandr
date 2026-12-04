import { defineConfig, devices } from '@playwright/test'

const PORT = 4322
const ORIGIN = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFileName}/{arg}-{projectName}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: ORIGIN,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    connectOptions: {
      wsEndpoint: process.env.PW_BROWSER_WS ?? 'ws://127.0.0.1:3333/',
      exposeNetwork: '<loopback>',
    },
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `astro build && PORT=${PORT} bun visual/serve-dist.ts`,
    url: ORIGIN,
    reuseExistingServer: !process.env.CI,
  },
})
