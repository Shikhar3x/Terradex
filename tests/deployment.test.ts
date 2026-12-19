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

it('also blocks private values under renamed public variables on previews', () => {
  const result = check({
    VERCEL_ENV: 'preview',
    CLERK_SECRET_KEY: 'test-private-value',
    NEXT_PUBLIC_OTHER: 'test-private-value',
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('NEXT_PUBLIC_OTHER')
  expect(result.stderr).not.toContain('test-private-value')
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

it('checks the access mode and requires an explicit Vercel host for development keys', () => {
  const env = {
    VERCEL_ENV: 'production',
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_example',
    CLERK_SECRET_KEY: 'sk_test_example',
    TERRADEX_ALLOWED_USER_IDS: 'user_example',
    OPENAI_API_KEY: 'private-example',
    MONGODB_URI: 'mongodb+srv://example.invalid',
  }
  expect(check(env).status).toBe(1)
  const personal = { ...env, TERRADEX_PERSONAL_HOST: 'my-guide.vercel.app' }
  expect(check(personal).status).toBe(0)
  const shared = { ...personal, TERRADEX_ACCESS: 'authenticated', TERRADEX_ALLOWED_USER_IDS: '' }
  expect(check(shared).status).toBe(0)
  expect(check({ ...shared, TERRADEX_ALLOWED_USER_IDS: 'user_previous' }).status).toBe(0)
  expect(check({ ...shared, TERRADEX_ACCESS: 'invalid' }).status).toBe(1)
  expect(check({ ...shared, TERRADEX_PERSONAL_HOST: '' }).status).toBe(1)
  expect(check({ ...shared, CLERK_SECRET_KEY: '' }).status).toBe(1)
  for (const host of ['*.vercel.app', 'my-guide.vercel.app.invalid', 'a.vercel.app/path'])
    expect(check({ ...env, TERRADEX_PERSONAL_HOST: host }).status).toBe(1)
  for (const id of ['', 'invalid', 'user_one,user_two'])
    expect(check({ ...personal, TERRADEX_ALLOWED_USER_IDS: id }).status).toBe(1)
  expect(check({ ...personal, CLERK_SECRET_KEY: 'sk_live_example' }).status).toBe(1)
  expect(check({ ...personal, NEXT_PUBLIC_OPENAI_API_KEY: env.OPENAI_API_KEY }).status).toBe(1)
})
