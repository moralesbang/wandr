import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const ORIGIN = `https://localhost:${PORT}`

// The SPA as production serves it: built, and from the API's own origin. Over HTTPS, with a
// throwaway certificate (e2e/support/certificate.ts), because WebKit on Linux drops the
// Secure session cookie over plain http://localhost (spec D10).
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: ORIGIN,
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'] } },
    { name: 'webkit', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command:
      'bun e2e/support/certificate.ts && bun --env-file=../api/.env.test ../api/src/index.ts',
    env: {
      PORT: String(PORT),
      WEB_DIST: 'dist',
      TLS_CERT_FILE: '.certs/localhost.pem',
      TLS_KEY_FILE: '.certs/localhost-key.pem',
    },
    url: `${ORIGIN}/api/health`,
    ignoreHTTPSErrors: true,
    reuseExistingServer: !process.env.CI,
  },
})
