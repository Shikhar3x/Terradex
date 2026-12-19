import { test, expect, type Page } from '@playwright/test'
import { fixture } from './fixture'
const checkWidth = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
test('home, category navigation and missing credentials', async ({ page, request }, info) => {
  const r = await request.get('/api/stats')
  expect(r.status()).toBe(503)
  expect((await r.json()).error).toContain('Clerk')
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /What will/ })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await checkWidth(page)
  await page.screenshot({ path: 'test-results/' + info.project.name + '.png' })
  await page.getByRole('button', { name: 'View all' }).click()
  await expect(page.getByRole('link', { name: 'Technology' })).toContainText('💻')
  await page.getByRole('link', { name: 'Fungi' }).click()
  await expect(page.getByLabel('Category')).toHaveValue('Fungi')
  await checkWidth(page)
  await page.getByRole('link', { name: 'Set up TerraDex' }).click()
  await expect(page.getByText('OPENAI_API_KEY')).toBeVisible()
  await checkWidth(page)
})
test('location and reference consent do not carry over to another photo', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 40.123456, longitude: 20.654321 })
  await page.goto('/scan?upload=1')
  const file = page.getByLabel('Photo file')
  const wiki = page.getByRole('checkbox', { name: /Wikipedia/ })
  const addLocation = page.getByRole('button', { name: 'Add approximate location' })
  await file.setInputFiles('public/icon-512.png')
  await wiki.check()
  await addLocation.click()
  await expect(page.getByRole('button', { name: 'Remove location' })).toBeVisible()
  await file.setInputFiles('public/icon-192.png')
  await expect(addLocation).toBeEnabled()
  await expect(wiki).not.toBeChecked()
})
test('live capture, switch, retake and upload, rate limits and network loss', async ({ page }) => {
  await page.route('**/voice/piper.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: 'self.onmessage = () => {}' }),
  )
  await page.route('**/api/health', (route) => route.fulfill({ json: { ok: true } }))
  await page.goto('/scan')
  const capture = page.getByRole('button', { name: 'Capture' })
  await expect(capture).toBeEnabled({ timeout: 15000 })
  await page.getByLabel('Switch camera').click()
  await capture.click()
  await expect(page.getByAltText('Photo preview')).toBeVisible()
  await page.getByText('Retake').click()
  await expect(capture).toBeEnabled()
  await page.getByLabel('Photo file').setInputFiles('public/icon-512.png')
  await expect(page.getByAltText('Photo preview')).toBeVisible()
  await checkWidth(page)
  const action = page.getByRole('button', { name: 'Identify & save' })
  await page.route('**/api/analyze', (route) =>
    route.fulfill({ status: 429, json: { error: 'Daily limit reached' } }),
  )
  await action.click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('limit')
  await page.route('**/api/analyze', (route) => route.abort())
  await action.click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Connection lost')
})
test('multi-subject selection, playback, voice edit, chat, notes and delete', async ({ page }) => {
  // A failed model load should read the result with the device voice, without a second tap.
  await page.route('**/voice/piper.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'self.onmessage = ({data}) => { if (data.text) self.postMessage({ error: true }) }',
    }),
  )
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        addEventListener() {},
        removeEventListener() {},
        speak(utterance: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = (document.body.dataset.spoken || '') + utterance.text
        },
        pause() {},
        resume() {},
        cancel() {},
      },
    })
  })
  let i = 0,
    removed = false
  await page.route('**/api/analyze', (route) =>
    route.fulfill({ json: ++i === 1 ? { objects: ['Green fern', 'Rock'] } : { id: fixture.id } }),
  )
  await page.route('**/api/discoveries/' + fixture.id, (route) => {
    if (route.request().method() === 'DELETE') removed = true
    if (route.request().method() === 'PATCH')
      return route.fulfill({ json: route.request().postDataJSON() })
    return route.fulfill({ json: { discovery: fixture, messages: [] } })
  })
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.route('**/api/transcribe', (route) => route.fulfill({ json: { text: 'What is a fern' } }))
  await page.route('**/api/chat', (route) =>
    route.fulfill({ json: [{ role: 'assistant', text: 'A vascular plant.', language: 'English' }] }),
  )
  await page.route('**/api/health', (route) => route.fulfill({ json: { ok: true } }))
  await page.goto('/scan?upload=1')
  await page.getByLabel('Photo file').setInputFiles('public/icon-512.png')
  await page.getByText('Identify & save').click()
  await expect(page.getByText('Green fern')).toBeVisible()
  expect(await page.locator('body').getAttribute('data-spoken')).toBeNull()
  await page.getByText('Green fern').click()
  await expect(page.getByRole('heading', { name: 'Fern', exact: true })).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-spoken', fixture.narration)
  await expect(page.getByRole('link', { name: 'Flora' })).toContainText('🌿')
  const chart = page.getByRole('region', { name: 'How a fern reproduces' })
  await expect(chart).toContainText('travel on the wind')
  await chart.screenshot({ path: 'test-results/graph-' + test.info().project.name + '.png' })
  await chart.getByRole('button', { name: 'Next step' }).click()
  await expect(chart).toContainText('gametophyte')
  await chart.getByRole('button', { name: 'Young fern' }).click()
  await expect(chart).toContainText('roots and fronds')
  await chart.getByRole('button', { name: 'Start over' }).click()
  await expect(chart).toContainText('travel on the wind')
  await chart.getByRole('button', { name: 'Traits' }).click()
  const traits = page.getByRole('region', { name: 'Key traits' })
  await expect(traits).toContainText('Spores')
  await traits.screenshot({ path: 'test-results/traits-' + test.info().project.name + '.png' })
  await traits.getByRole('button', { name: 'Process' }).click()
  await expect(chart).toBeVisible()
  await checkWidth(page)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'Replay' }).click()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Record question' }).click()
  const stop = page.getByLabel('Stop and transcribe')
  await expect(stop).toBeEnabled()
  await page.waitForTimeout(650)
  await stop.click()
  const q = page.getByRole('textbox', { name: 'Question', exact: true })
  await expect(q).toHaveValue('What is a fern')
  await q.fill('What is a fern?')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('A vascular plant.', { exact: true })).toBeVisible()
  await page.getByLabel('Personal notes').fill('Park trail')
  await page.getByText('Save notes').click()
  await expect(page.getByText('Notes saved')).toBeVisible()
  await page.getByRole('button', { name: 'Delete discovery', exact: true }).click()
  await page.getByText('Delete permanently').click()
  await expect(page).toHaveURL(/collection/)
  expect(removed).toBe(true)
})
test('older saved scans have a trait map and themed category and type labels', async ({ page }) => {
  const analysis = { ...fixture.analysis, diagram: undefined }
  const discovery = { ...fixture, analysis, types: ['Aqua', 'Pyro', 'Volt'] }
  await page.route('**/api/discoveries/' + fixture.id, (route) =>
    route.fulfill({ json: { discovery, messages: [] } }),
  )
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.goto('/discovery/' + fixture.id)
  await expect(page.getByRole('region', { name: 'Key traits' })).toContainText('Spores')
  await expect(page.getByRole('button', { name: 'Process' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Aqua' })).toHaveCSS(
    'border-top-color',
    'rgb(3, 102, 185)',
  )
  await expect(page.getByRole('link', { name: 'Pyro' })).toHaveCSS(
    'background-color',
    'rgb(255, 171, 85)',
  )
  await expect(page.getByRole('link', { name: 'Volt' })).toHaveCSS(
    'background-color',
    'rgb(255, 227, 71)',
  )
  await checkWidth(page)
})
test('collection query, category, type, favorites and layout', async ({ page }) => {
  let params = new URLSearchParams()
  await page.route('**/api/discoveries?*', (route) => {
    params = new URL(route.request().url()).searchParams
    return route.fulfill({ json: { items: [fixture], next: null } })
  })
  await page.goto('/collection')
  await page.getByLabel('Search').fill('fern')
  await expect.poll(() => params.get('q')).toBe('fern')
  await page.getByLabel('Category').selectOption('Plants')
  await expect(page.getByLabel('Category')).toHaveCSS('background-color', 'rgb(167, 239, 153)')
  await expect(page.getByLabel('Category').locator('option:checked')).toHaveText('🌱 Plants')
  await expect(page.getByRole('option', { name: '⚡ Volt' })).toHaveCount(1)
  await page.getByLabel('Type', { exact: true }).selectOption('Bio')
  await page.getByRole('button', { name: 'Favorites', exact: true }).click()
  await expect
    .poll(() => Object.fromEntries(params))
    .toEqual({ q: 'fern', category: 'Plants', type: 'Bio', favorite: '1' })
  await page.getByLabel('List', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fern' })).toBeVisible()
  await checkWidth(page)
})
