import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 45000,
  workers: 1,
  webServer: {
    // These browser fixtures exercise the local preview. Never use personal service credentials.
    env: {
      CLERK_SECRET_KEY: '',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: '',
      TERRADEX_ALLOWED_USER_IDS: '',
      MONGODB_URI: '',
      OPENAI_API_KEY: '',
    },
    command: 'npm run start -- --hostname 127.0.0.1 --port 3121',
    url: 'http://127.0.0.1:3121',
    reuseExistingServer: false,
    timeout: 90000,
  },
  use: {
    baseURL: 'http://127.0.0.1:3121',
    channel: process.env.PW_CHANNEL || 'chrome',
    permissions: ['camera', 'microphone'],
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
})
