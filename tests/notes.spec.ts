import { expect, test } from '@playwright/test'
import { fixture } from './fixture'

test('personal notes confirm writes, survive reload, and preserve drafts for retry', async ({
  page,
}, info) => {
  let stored = ''
  let attempts = 0
  await page.route('**/api/discoveries/' + fixture.id, async (route) => {
    if (route.request().method() === 'GET')
      return route.fulfill({ json: { discovery: { ...fixture, notes: stored }, messages: [] } })
    expect(route.request().method()).toBe('PATCH')
    const { notes } = route.request().postDataJSON()
    attempts++
    if (attempts === 2) return route.abort()
    if (attempts === 3) return route.fulfill({ json: { notes: stored } })
    stored = notes
    return route.fulfill({ json: { notes: stored } })
  })
  await page.route('**/api/images/*', (route) => route.fulfill({ path: 'public/icon-192.png' }))
  await page.goto('/discovery/' + fixture.id)
  const panel = page.locator('#notes')
  const editor = panel.getByRole('textbox', { name: 'Personal notes' })
  const save = panel.getByRole('button', { name: 'Save notes' })
  const edit = panel.getByRole('button', { name: 'Edit notes' })
  const status = panel.getByRole('status')
  const text = 'Near the river 🌱\nबारिश के बाद'
  await expect(save).toBeDisabled()
  await editor.fill(text)
  await expect(status).toHaveText('Unsaved changes')
  await save.click()
  await expect(status).toHaveText('Notes saved')
  await expect(editor).toHaveCount(0)
  await expect(panel.locator('p')).toHaveText(text)
  await panel.screenshot({ path: 'test-results/notes-' + info.project.name + '.png' })
  await page.reload()
  await expect(panel.locator('p')).toHaveText(text)
  await edit.click()
  await expect(editor).toHaveValue(text)
  await editor.fill('Revision')
  await save.click()
  await expect(panel.getByRole('alert')).toContainText('Connection lost')
  await expect(editor).toHaveValue('Revision')
  await expect(save).toBeEnabled()
  await save.click()
  await expect(panel.getByRole('alert')).toContainText('confirm')
  await expect(status).toHaveText('Unsaved changes')
  await save.click()
  await expect(status).toHaveText('Notes saved')
  await page.reload()
  await expect(panel.locator('p')).toHaveText('Revision')
  await edit.click()
  await editor.fill('Discarded')
  await panel.getByRole('button', { name: 'Cancel' }).click()
  await expect(panel.locator('p')).toHaveText('Revision')
  await edit.click()
  await editor.clear()
  await panel.getByRole('button', { name: 'Clear notes' }).click()
  await expect(status).toHaveText('Notes cleared')
  await page.reload()
  await expect(editor).toHaveValue('')
  expect(attempts).toBe(5)
})
