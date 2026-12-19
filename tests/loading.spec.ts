import { expect, test } from '@playwright/test'
import { fixture } from './fixture'

test('the dinosaur waits for the real response and respects reduced motion', async ({ page }, info) => {
  const { promise, resolve } = Promise.withResolvers<void>()
  await page.route('**/api/discoveries/' + fixture.id, async (route) => {
    await promise
    await route.fulfill({ json: { discovery: fixture, messages: [] } })
  })
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/discovery/' + fixture.id)
  const loader = page.getByRole('status', { name: 'Loading your discovery' })
  try {
    await expect(loader.locator('svg[aria-hidden="true"]')).toBeVisible()
    const animations = () =>
      loader.locator('svg').evaluate((el) => el.getAnimations({ subtree: true }).length)
    await expect.poll(animations).toBeGreaterThan(0)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'test-results/loader-' + info.project.name + '.png' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(animations).toBe(0)
    await expect(loader).toBeVisible()
  } finally {
    resolve()
  }
  await expect(page.getByRole('heading', { name: fixture.name, exact: true })).toBeVisible()
  await expect(loader).toHaveCount(0)
})

test('the collection skeleton fits the screen and clears on a failed request', async ({
  page,
}, info) => {
  const { promise, resolve } = Promise.withResolvers<void>()
  await page.route(
    (url) => url.pathname === '/api/discoveries',
    async (route) => {
      await promise
      await route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } })
    },
  )
  await page.goto('/collection')
  const loader = page.getByRole('status', { name: 'Loading your collection' })
  try {
    await expect(loader).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: 'test-results/cards-' + info.project.name + '.png' })
  } finally {
    resolve()
  }
  await expect(loader).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /field guide/ })).toBeVisible()
})

test('the scan overlay keeps the subject visible while identifying it', async ({ page }, info) => {
  const { promise, resolve } = Promise.withResolvers<void>()
  await page.route('**/api/health', (route) => route.fulfill({ json: { ok: true } }))
  await page.route('**/api/analyze', async (route) => {
    await promise
    await route.fulfill({ json: { objects: ['Globe', 'Star'] } })
  })
  await page.goto('/scan?upload=1')
  await page.getByLabel('Photo file').setInputFiles('public/icon-512.png')
  await page.getByRole('button', { name: 'Identify & save' }).click()
  const loader = page.getByRole('status', { name: 'Identifying your subject' })
  try {
    await expect(loader.locator('svg')).toBeVisible()
    await expect(loader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.getByAltText('Photo preview')).toBeVisible()
    await page.screenshot({ path: 'test-results/scan-loader-' + info.project.name + '.png' })
  } finally {
    resolve()
  }
  await expect(page.getByText('Which subject?')).toBeVisible()
  await expect(loader).toHaveCount(0)
})
