import { it, expect, beforeAll, afterAll, vi } from 'vitest'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import * as db from '../lib/db'
import * as api from '../lib/api'
import { specimen } from './fixture'
import { auth } from '@clerk/nextjs/server'
import { identification, defaults, limits } from '../lib/schema'
import { validateResult, reference, identify, transcribe, service } from '../lib/ai'
import { photo, recording } from '../lib/media'
import sharp from 'sharp'
vi.mock('@clerk/nextjs/server', () => ({ auth: vi.fn() }))
function login(userId: string | null) {
  vi.mocked(auth).mockResolvedValue({ userId } as Awaited<ReturnType<typeof auth>>)
}
let mongo: MongoMemoryReplSet
beforeAll(async () => {
  vi.stubEnv('MONGOMS_DOWNLOAD_DIR', resolve('node_modules/.cache/mongodb'))
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  vi.stubEnv('MONGODB_URI', mongo.getUri())
  vi.stubEnv('MONGODB_DB_NAME', 'terradex_tests')
  vi.stubEnv('TERRADEX_ACCESS', 'restricted')
  vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', 'alice,bob')
  vi.stubEnv('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY', 'test')
  vi.stubEnv('CLERK_SECRET_KEY', 'test')
  vi.stubEnv('OPENAI_API_KEY', '')
})
afterAll(async () => {
  if (mongo) {
    await (await db.database()).client.close()
    await mongo.stop()
  }
  vi.unstubAllEnvs()
})
function req(path: string, method = 'GET', body?: object) {
  return new Request('http://localhost/api/' + path, {
    method,
    headers: {
      'content-length': '100',
      'content-type': 'application/json',
      'Idempotency-Key': crypto.randomUUID(),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}
it('rejects invalid request origins, formats and sizes before writing settings', async () => {
  login('alice')
  for (const [header, value, status] of [
    ['origin', 'null', 403],
    ['origin', 'https://other.invalid', 403],
    ['sec-fetch-site', 'cross-site', 403],
    ['content-type', 'text/plain', 415],
    ['content-length', '-1', 411],
    ['content-length', '24001', 413],
  ] as const) {
    const request = req('settings', 'PATCH', { language: 'Hindi' })
    request.headers.set('host', 'localhost')
    request.headers.set(header, value)
    expect((await api.configure(request)).status).toBe(status)
  }
  const sameOrigin = req('settings', 'PATCH', { language: 'English' })
  sameOrigin.headers.set('host', 'localhost')
  sameOrigin.headers.set('origin', 'http://localhost')
  expect((await api.configure(sameOrigin)).status).toBe(200)
})
it('lets new Clerk accounts use their own collection without approval in authenticated mode', async () => {
  vi.stubEnv('TERRADEX_ACCESS', 'authenticated')
  try {
    login(null)
    expect((await api.stats(req('stats'))).status).toBe(401)
    login('new-google-user')
    expect((await api.settings(req('settings'))).status).toBe(200)
    const { id } = await db.save('new-google-user', specimen, Buffer.from('photo'), 'English', [])
    try {
      expect((await api.details(req('discoveries/' + id))).status).toBe(200)
      login('new-email-user')
      expect((await (await api.stats(req('stats'))).json()).total).toBe(0)
      expect((await api.details(req('discoveries/' + id))).status).toBe(404)
      expect((await api.discard(req('discoveries/' + id, 'DELETE'))).status).toBe(404)
    } finally {
      await db.remove('new-google-user', id)
    }
  } finally {
    vi.stubEnv('TERRADEX_ACCESS', 'restricted')
  }
})
it('requires explicit approval in restricted mode and respects changes on the next request', async () => {
  login('alice')
  const original = process.env.TERRADEX_ALLOWED_USER_IDS
  try {
    for (const empty of [undefined, '', ' ,  ']) {
      vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', empty)
      expect((await api.health(req('health'))).status).toBe(403)
    }
    vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', 'other, alice ')
    expect((await api.health(req('health'))).status).toBe(200)
    vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', 'alice2')
    expect((await api.health(req('health'))).status).toBe(403)
  } finally {
    vi.stubEnv('TERRADEX_ALLOWED_USER_IDS', original)
  }
})
it('rejects anonymous and non-approved users before opening data', async () => {
  login(null)
  expect((await api.stats(req('stats'))).status).toBe(401)
  login('eve')
  expect((await api.stats(req('stats'))).status).toBe(403)
  login('alice')
  expect((await api.health(req('health'))).status).toBe(200)
  expect(() => service()).toThrow('OPENAI_API_KEY')
  expect((await api.configure(req('settings', 'PATCH', { userId: 'bob' }))).status).toBe(400)
})
it('isolates settings, records, images, notes and messages and cascades deletion', async () => {
  const { db: database } = await db.database()
  const photo = Buffer.from('private bytes')
  const { id } = await db.save('alice', specimen, photo, 'English', [])
  const d = await db.get(database, 'alice', id)
  await db.append(database, 'alice', id, [
    { role: 'user', text: 'private message', language: 'English' },
  ])
  // Even a colliding discovery ID in another account must never join into this export.
  await database.collection('conversations').insertOne({
    userId: 'bob',
    discoveryId: id,
    messages: [{ role: 'user', text: 'other account', language: 'English' }],
  })
  await db.settings(database, 'alice', { language: 'Hindi' })
  expect(await db.settings(database, 'bob')).toEqual(defaults)
  expect((await db.settings(database, 'alice')).language).toEqual('Hindi')
  const path = 'discoveries/' + id,
    image = 'images/' + d.imageId
  login('bob')
  for (const r of [
    api.details(req(path)),
    api.update(req(path, 'PATCH', { isFavorite: true })),
    api.image(req(image)),
    api.discard(req(path, 'DELETE')),
    api.chat(req('chat', 'POST', { id, question: 'Hi' })),
  ])
    expect((await r).status).toBe(404)
  expect(await db.history(database, 'bob', id)).toHaveLength(1)
  expect((await db.stats(database, 'bob')).total).toBe(0)
  expect(await (await api.download(req('export'))).text()).not.toContain('private')
  login('alice')
  expect(await (await api.image(req(image))).text()).toBe('private bytes')
  expect((await api.update(req(path, 'PATCH', { notes: 'Hello', isFavorite: true }))).status).toBe(200)
  expect((await db.stats(database, 'alice')).favorites).toBe(1)
  expect(
    (await db.list(database, 'alice', { q: 'poLY', category: 'Plants', favorite: '1', type: 'Bio' }))
      .items,
  ).toHaveLength(1)
  expect((await db.list(database, 'alice', { q: '.*' })).items).toHaveLength(0)
  const archive = await (await api.download(req('export'))).json()
  const row = archive.discoveries.find((item: { id: string }) => item.id === id)
  expect(row.messages).toEqual([{ role: 'user', text: 'private message', language: 'English' }])
  for (const key of ['userId', '_id', 'conversation', 'compressedImageData'])
    expect(row).not.toHaveProperty(key)
  await db.save('alice', specimen, photo, 'English', [])
  const first = await db.list(database, 'alice', { limit: 1 })
  expect(first.next).toBeTruthy()
  expect((await db.list(database, 'alice', { limit: 1, cursor: first.next })).items[0].id).toBe(id)
  expect((await api.discard(req(path, 'DELETE'))).status).toBe(200)
  expect((await api.image(req(image))).status).toBe(404)
  expect(await db.history(database, 'alice', id)).toEqual([])
  expect(await db.history(database, 'bob', id)).toHaveLength(1)
  await database.collection('conversations').deleteOne({ userId: 'bob', discoveryId: id })
})
it('reads notes back after saving, editing, favoriting and clearing with ownership checks', async () => {
  login('alice')
  const { id } = await db.save('alice', specimen, Buffer.from('photo'), 'English', [])
  const path = 'discoveries/' + id
  const read = async () => (await (await api.details(req(path))).json()).discovery.notes
  const update = (notes: string) => api.update(req(path, 'PATCH', { notes }))
  const original = 'Along the trail 🌱\nबारिश के बाद'
  expect(await (await update(original)).json()).toEqual({ notes: original })
  expect(await read()).toBe(original)
  login('bob')
  expect((await update('overwrite')).status).toBe(404)
  login('alice')
  expect((await update('a'.repeat(5001))).status).toBe(400)
  expect(await (await api.update(req(path, 'PATCH', { isFavorite: true }))).json()).toEqual({
    isFavorite: true,
  })
  expect(await read()).toBe(original)
  expect((await update('Updated')).status).toBe(200)
  expect(await read()).toBe('Updated')
  expect(await (await update('')).json()).toEqual({ notes: '' })
  expect(await read()).toBe('')
})
it('enforces persistent limits and duplicate protection under concurrency', async () => {
  const { db: database } = await db.database()
  const charge = (id: string) => db.charge(database, 'bob', 'analysisCount', id)
  await charge('same')
  await expect(charge('same')).rejects.toMatchObject({ status: 429 })
  const rs = await Promise.allSettled(Array.from({ length: 38 }, (_, i) => charge('id' + i)))
  expect(rs.filter((r) => r.status === 'fulfilled')).toHaveLength(limits.analysisCount - 1)
})
it('validates schemas, alternatives, object selection and poor images', () => {
  expect(identification.safeParse({ ...specimen, identificationCertainty: 92 }).success).toBe(false)
  expect(
    validateResult({ objects: ['leaf', 'bird'], discovery: null, clarification: null }).objects,
  ).toHaveLength(2)
  expect(() =>
    validateResult({
      objects: [],
      discovery: { ...specimen, identificationCertainty: 'low' },
      clarification: null,
    }),
  ).toThrow()
  expect(() => validateResult({ objects: [], discovery: null, clarification: 'Try again' })).toThrow(
    'Try again',
  )
})
it('checks and sanitizes photo bytes and audio signatures', async () => {
  const bytes = await sharp(await readFile('public/icon-192.png'))
    .jpeg()
    .withMetadata()
    .toBuffer()
  const sanitized = await photo(new File([new Uint8Array(bytes)], 'a.jpg', { type: 'image/jpeg' }))
  expect((await sharp(sanitized).metadata()).exif).toBeUndefined()
  await expect(photo(new File(['no'], 'x.jpg', { type: 'image/jpeg' }))).rejects.toThrow()
  await expect(recording(new File(['no'], 'x.webm', { type: 'audio/webm' }))).rejects.toThrow()
})
it('uses the real OpenAI SDK serialization and parsing against test-only network responses', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'test-only')
  const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    if (String(url).includes('/transcriptions')) return Response.json({ text: 'How old?' })
    if (String(url).includes('wikipedia'))
      return Response.json({ query: { pages: [{ pageid: 42, title: 'Fern', ns: 0 }] } })
    const payload = JSON.parse(String(init?.body))
    expect(payload.store).toBe(false)
    expect(payload.input[0].content[1].type).toBe('input_image')
    expect(payload.text.format.type).toBe('json_schema')
    return Response.json({
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: [
            {
              type: 'output_text',
              text: JSON.stringify({ objects: [], clarification: null, discovery: specimen }),
            },
          ],
        },
      ],
    })
  })
  try {
    expect((await identify(Buffer.from('photo'), defaults)).discovery?.name).toBe('Fern')
    expect(await transcribe(Buffer.from('audio'), 'webm', 'audio/webm')).toBe('How old?')
    expect((await reference('Fern'))[0].url).toContain('curid=42')
    expect(await reference('https://untrusted.invalid')).toEqual([])
  } finally {
    mock.mockRestore()
  }
})
it('runs selection, photo analysis, conversation, comparison and export through the authenticated routes', async () => {
  login('alice')
  vi.stubEnv('OPENAI_API_KEY', 'test-only')
  const { db: database } = await db.database()
  const bytes = await sharp('public/icon-192.png').jpeg().toBuffer()
  const send = async (focus?: string) => {
    const form = new FormData()
    form.set('image', new File([new Uint8Array(bytes)], 'scene.jpg', { type: 'image/jpeg' }))
    form.set('location', JSON.stringify({ latitude: 40.500123, longitude: -35.234678 }))
    if (focus) form.set('focus', focus)
    const request = new Request('http://localhost/api/analyze', {
      method: 'POST',
      body: form,
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    })
    request.headers.set('content-length', String((await request.clone().arrayBuffer()).byteLength))
    return api.analyze(request)
  }
  const replies = [
    { objects: ['Fern', 'Rock'], discovery: null, clarification: null },
    { objects: [], discovery: specimen, clarification: null },
    { answer: 'By spores.' },
    { summary: 'A comparison', rows: [{ property: 'Habitat', left: 'Unknown', right: 'Unknown' }] },
  ]
  const mock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const body = String(init?.body)
    expect(body).not.toContain('latitude')
    return Response.json({
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: [{ type: 'output_text', text: JSON.stringify(replies.shift()) }],
        },
      ],
    })
  })
  try {
    const previous = await db.stats(database, 'alice')
    expect((await (await send()).json()).objects).toEqual(['Fern', 'Rock'])
    expect((await db.stats(database, 'alice')).total).toBe(previous.total)
    const { id } = await (await send('Fern')).json()
    expect((await db.get(database, 'alice', id)).optionalLocation).toEqual({
      latitude: 40.5,
      longitude: -35.235,
    })
    const answer = await api.chat(req('chat', 'POST', { id, question: 'How does it reproduce?' }))
    expect((await answer.json())[1].text).toBe('By spores.')
    const other = await db.save('alice', { ...specimen, name: 'Second plant' }, bytes, 'English', [])
    const comparison = await api.compare(req('compare', 'POST', { left: id, right: other.id }))
    expect((await comparison.json()).summary).toBe('A comparison')
    const exported = await (await api.download(req('export'))).json()
    expect(exported.discoveries.find((d: { id: string }) => d.id === id).messages).toHaveLength(2)
    expect(mock).toHaveBeenCalledTimes(4)
  } finally {
    mock.mockRestore()
  }
})
