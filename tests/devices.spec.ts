import { test, expect } from '@playwright/test'
import { fixture } from './fixture'

// This test intercepts private API calls across full page loads. The real worker is tested separately.
test.use({ serviceWorkers: 'block', actionTimeout: 12000 })

test('layout, navigation, upload and discovery on supported browser engines', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const width = async () => {
    await page.evaluate(() => document.fonts.ready)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow, page.url()).toBeLessThanOrEqual(1)
  }
  await page.route('**/api/discoveries/' + fixture.id, (route) =>
    route.fulfill({ json: { discovery: fixture, messages: [] } }),
  )
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.goto('/')
  await page.getByRole('button', { name: 'View all' }).click()
  await width()
  await page.getByRole('link', { name: 'Technology', exact: true }).click()
  await expect(page.getByLabel('Category')).toHaveValue('Technology')
  await width()
  await page.goto('/scan?upload=1')
  await page.getByLabel('Photo file').setInputFiles('public/icon-512.png')
  await expect(page.getByAltText('Photo preview')).toBeVisible()
  await width()
  await page.goto('/discovery/' + fixture.id)
  await page.getByRole('button', { name: 'Next step' }).click()
  await expect(page.getByText(/gametophyte/)).toBeVisible()
  await width()
  await page.getByRole('button', { name: 'Traits' }).click()
  await expect(page.getByText('Spores', { exact: true })).toBeVisible()
  await width()
  if (info.project.name === 'phone') {
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 844, height: 390 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(viewport)
      await width()
    }
  }
  for (const path of ['/compare', '/profile', '/sign-in', '/sign-up']) {
    await page.goto(path)
    await expect(page.locator('main')).toBeVisible()
    await width()
  }
  expect(errors).toEqual([])
})
