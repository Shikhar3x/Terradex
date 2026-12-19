import OpenAI from 'openai'
import { MongoClient } from 'mongodb'

const authenticated = process.env.TERRADEX_ACCESS === 'authenticated'
const required = [
  'OPENAI_API_KEY',
  'MONGODB_URI',
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY',
  ...(authenticated ? [] : ['TERRADEX_ALLOWED_USER_IDS']),
]
const missing = required.filter((k) => !process.env[k]?.trim())
if (missing.length) {
  console.error('Set these values in .env.local first — ' + missing.join(', '))
  process.exit(1)
}

async function check(label, operation) {
  try {
    await operation()
    console.log('OK · ' + label)
  } catch (e) {
    console.error(
      'Failed · ' + label + (typeof e?.status === 'number' ? ' (HTTP ' + e.status + ')' : ''),
    )
    process.exitCode = 1
  }
}
await check('MongoDB connection and transaction support', async () => {
  const client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 15000,
  })
  try {
    const db = client.db(process.env.MONGODB_DB_NAME || 'terradex')
    await db.command({ ping: 1 })
    const server = await db.command({ hello: 1 })
    if (!server.setName && server.msg !== 'isdbgrid') throw Error()
  } finally {
    await client.close()
  }
})
await check('Clerk credentials and access settings', async () => {
  if (!/^pk_(live|test)_/.test(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)) throw Error()
  if (authenticated) {
    const response = await fetch('https://api.clerk.com/v1/instance', {
      headers: { Authorization: 'Bearer ' + process.env.CLERK_SECRET_KEY },
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    const expected = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.startsWith('pk_test_')
      ? 'development'
      : 'production'
    if (!response.ok || (await response.json()).environment_type !== expected) throw Error()
    return
  }
  const ids = process.env.TERRADEX_ALLOWED_USER_IDS.split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  if (!ids.length) throw Error()
  for (const id of ids) {
    const response = await fetch('https://api.clerk.com/v1/users/' + encodeURIComponent(id), {
      headers: { Authorization: 'Bearer ' + process.env.CLERK_SECRET_KEY },
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok || (await response.json()).id !== id) throw Error()
  }
})
const ai = new OpenAI({ timeout: 15000, maxRetries: 0 })
for (const model of [
  process.env.OPENAI_MODEL || 'gpt-6.2-sol',
  process.env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-transcribe',
]) {
  await check('OpenAI model metadata for ' + model, () => ai.models.retrieve(model))
}
