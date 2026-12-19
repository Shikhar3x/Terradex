import { expect, test } from '@playwright/test'
import { fixture } from './fixture'

// The regular suite uses a small PCM sample and the browser's real Web Audio output.
// Set TERRADEX_TEST_PIPER=1 to run this test with the real local Piper worker and public model.
const live = process.env.TERRADEX_TEST_PIPER === '1'
test('the scan tap activates output, speaks once and stays quiet on revisit', async ({ page }) => {
  test.setTimeout(live ? 160000 : 45000)
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof start>) {
      start.apply(this, args)
      const audible = this.buffer?.getChannelData(0).some((value) => Math.abs(value) > 0.001)
      if (audible && this.context.state === 'running') {
        document.body.dataset.starts = String(Number(document.body.dataset.starts || 0) + 1)
      }
    }
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new Error('Storage unavailable')
      },
    })
  })
  if (!live) {
    const wav = Buffer.alloc(44 + 8000 * 5, 128)
    wav.write('RIFF')
    wav.writeUInt32LE(wav.length - 8, 4)
    wav.write('WAVEfmt ', 8)
    wav.writeUInt32LE(16, 16)
    wav.writeUInt16LE(1, 20)
    wav.writeUInt16LE(1, 22)
    wav.writeUInt32LE(8000, 24)
    wav.writeUInt32LE(8000, 28)
    wav.writeUInt16LE(1, 32)
    wav.writeUInt16LE(8, 34)
    wav.write('data', 36)
    wav.writeUInt32LE(wav.length - 44, 40)
    for (let i = 44; i < 844; i++) wav[i] += Math.round(8 * Math.sin(i / 4))
    await page.route('**/voice/piper.js', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: `let prepared=false; self.onmessage = ({data}) => {
        if(!data.text) {prepared=true;return}
        if(!prepared || data.text !== ${JSON.stringify(fixture.narration)}) return
        const bytes = Uint8Array.from(atob('${wav.toString('base64')}'), c=>c.charCodeAt(0))
        self.postMessage({blob:new Blob([bytes],{type:'audio/wav'})})
      }`,
      }),
    )
  }
  await page.route('**/api/health', (route) => route.fulfill({ json: { ok: true } }))
  await page.route('**/api/analyze', async (route) => {
    expect(await page.evaluate(() => navigator.userActivation.hasBeenActive)).toBe(true)
    await route.fulfill({ json: { id: fixture.id } })
  })
  await page.route('**/api/discoveries/' + fixture.id, (route) =>
    route.fulfill({ json: { discovery: fixture, messages: [] } }),
  )
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.goto('/scan')
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Identify & save' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-starts', '1', {
    timeout: live ? 130000 : 12000,
  })
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.locator('body')).toHaveAttribute('data-starts', '1')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Listen', exact: true })).toBeVisible()
  await expect(page.getByLabel('Personal notes')).toBeVisible()
  expect(await page.locator('body').getAttribute('data-starts')).toBeNull()
})
