import { it, expect, vi } from 'vitest'
import { failure, owner } from '../lib/api'
import { allowed } from '../lib/access'
import { preferences, identification } from '../lib/schema'
import { specimen } from './fixture'
import OpenAI from 'openai'
it('fails closed when missing Clerk configuration and rejects near matches', async () => {
  vi.stubEnv('TERRADEX_ACCESS', 'restricted')
  vi.stubEnv('CLERK_SECRET_KEY', '')
  vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', 'user_10, user_200')
  try {
    expect(allowed('user_1')).toBe(false)
    expect(allowed('user_200')).toBe(true)
    await expect(owner()).rejects.toMatchObject({ status: 503 })
  } finally {
    vi.unstubAllEnvs()
  }
})
it('redacts provider errors and reports throttling', () => {
  const error = new OpenAI.APIError(429, {}, 'private provider message', new Headers())
  expect(failure(error).status).toBe(429)
  expect(failure(error).message).not.toContain('private')
  expect(failure(new Error('private database error')).message).not.toContain('private')
})
it('rejects invalid categories and unapproved settings fields', () => {
  expect(identification.safeParse({ ...specimen, types: ['Magic'] }).success).toBe(false)
  expect(preferences.partial().safeParse({ clerkUserId: 'imposter' }).success).toBe(false)
  expect(
    preferences.partial().safeParse({ language: 'Hindi', explanationMode: 'Scientist' }).success,
  ).toBe(true)
})
