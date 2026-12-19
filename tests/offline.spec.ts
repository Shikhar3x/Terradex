import { test, expect } from '@playwright/test'
test('installs a public-only shell and navigates offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  const entries = await page.evaluate(async () => {
    const c = await caches.open('terradex-shell-2')
    return (await c.keys()).map((r) => new URL(r.url).pathname)
  })
  expect(entries.sort()).toEqual(['/globe.svg', '/icon-192.png', '/icon-512.png', '/offline.html'])
  await context.setOffline(true)
  await page.goto('/collection')
  await expect(page.getByText("You're offline")).toBeVisible()
})
