import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 3000)
const BASE_URL = `http://localhost:${PORT}`
const SERVER_START_TIMEOUT_MS = 120_000
/** Set by GitHub Actions. CI tests the production build (`npm run build` first); locally, the dev server. */
const IS_CI = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}-{platform}{ext}',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    ...devices['Desktop Chrome'],
  },
  expect: {
    toHaveScreenshot: {
      // Next's dev-mode badge floats over the page; keep it out of screenshots.
      stylePath: 'e2e/screenshot.css',
    },
  },
  forbidOnly: IS_CI,
  webServer: {
    command: `npm run ${IS_CI ? 'start' : 'dev'} -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !IS_CI,
    timeout: SERVER_START_TIMEOUT_MS,
  },
})
