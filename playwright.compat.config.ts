import { defineConfig } from '@playwright/test'
import standard from './playwright.config'

export default defineConfig({
  testDir: 'tests',
  testMatch: 'devices.spec.ts',
  timeout: 90000,
  workers: 1,
  webServer: standard.webServer,
  use: { baseURL: standard.use?.baseURL },
  outputDir: 'test-results/compat',
  projects: [
    {
      name: 'webkit-phone',
      use: {
        browserName: 'webkit',
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'webkit-tablet',
      use: {
        browserName: 'webkit',
        viewport: { width: 768, height: 1024 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
  ],
})
