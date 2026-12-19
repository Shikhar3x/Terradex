import { expect, it, vi } from 'vitest'
import { NextRequest, type NextFetchEvent } from 'next/server'
import { narrator } from '../lib/narrator'

const state = vi.hoisted(() => ({ userId: null as string | null }))
vi.mock('@clerk/nextjs/server', () => ({
  clerkMiddleware:
    (handle: (session: () => Promise<typeof state>, request: NextRequest) => Promise<Response>) =>
    (request: NextRequest) =>
      handle(async () => state, request),
}))
import proxy from '../proxy'

it('takes signed-in visitors straight to Explore without looping or redirecting OAuth callbacks', async () => {
  vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'test')
  vi.stubEnv('CLERK_SECRET_KEY', 'test')
  try {
    const request = async (path: string) => {
      const res = await proxy(new NextRequest('http://localhost:3000' + path), {} as NextFetchEvent)
      return res?.headers.get('location')
    }
    expect(await request('/sign-in')).toBeNull()
    state.userId = 'user_signed_in'
    for (const route of ['/sign-in', '/sign-up/', '/sign-in?redirect_url=/sign-in']) {
      expect(await request(route)).toBe('http://localhost:3000/')
    }
    for (const route of [
      '/',
      '/sign-in/sso-callback',
      '/sign-up/verify-email-address',
      '/api/health',
    ]) {
      expect(await request(route)).toBeNull()
    }
  } finally {
    vi.unstubAllEnvs()
    state.userId = null
  }
})
it('uses Piper for default English, honors explicit voices and avoids English models for Hindi', () => {
  expect(narrator('', 'English')?.model).toBe('en_US-lessac-medium')
  expect(narrator('piper:ryan', 'English')?.model).toBe('en_US-ryan-medium')
  expect(narrator('device', 'English')).toBeUndefined()
  expect(narrator('Previously saved voice', 'English')).toBeUndefined()
  expect(narrator('piper:ryan', 'Hindi')).toBeUndefined()
})
