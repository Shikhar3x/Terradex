import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

function check(env: Record<string, string>) {
  return spawnSync(process.execPath, ['scripts/check-deployment.mjs'], {
    env: { NODE_ENV: 'test', SystemRoot: process.env.SystemRoot, ...env },
    encoding: 'utf8',
  })
}

it('keeps local builds available and blocks incomplete Vercel production configuration', () => {
  expect(check({}).status).toBe(0)
  const absent = check({ VERCEL_ENV: 'production' })
  expect(absent.status).toBe(1)
  expect(absent.stderr).toContain('MONGODB_URI')
  expect(absent.stderr).toContain('TERRADEX_ALLOWED_USER_IDS')
})

it('catches development Clerk keys and browser-exposed private settings without printing values', () => {
  const env = {
    VERCEL_ENV: 'production',
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_example',
    CLERK_SECRET_KEY: 'sk_live_example',
    TERRADEX_ALLOWED_USER_IDS: 'user_example',
    OPENAI_API_KEY: 'private-example',
    MONGODB_URI: 'mongodb+srv://example.invalid',
  }
  expect(check(env).status).toBe(0)
  const invalid = check({
    ...env,
    CLERK_SECRET_KEY: 'sk_test_example',
    NEXT_PUBLIC_OPENAI_API_KEY: env.OPENAI_API_KEY,
  })
  expect(invalid.status).toBe(1)
  expect(invalid.stderr).toContain('production Clerk')
  expect(invalid.stderr).toContain('NEXT_PUBLIC_OPENAI_API_KEY')
  expect(invalid.stderr).not.toContain('private-example')
  expect(invalid.stderr).not.toContain('sk_test_example')
})
