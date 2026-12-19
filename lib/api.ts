import { auth } from '@clerk/nextjs/server'
import OpenAI from 'openai'
import { MongoError, type Db } from 'mongodb'
import { z } from 'zod'
import { allowed, configured, Problem, missing } from './access'
import * as store from './db'
import * as ai from './ai'
import { photo, recording } from './media'
import { idSchema, locationSchema, preferences } from './schema'

type Context = { db: Db; userId: string; req: Request; url: URL; id: string }
type Handler = (context: Context) => Promise<unknown>
export async function owner() {
  if (!configured())
    throw new Problem(503, 'Clerk is not configured. Set the Clerk keys in .env.local.')
  const { userId } = await auth()
  if (!userId) throw new Problem(401, 'Sign in to continue.')
  if (!allowed(userId)) throw new Problem(403, 'This account has not been approved.')
  return userId
}
export function failure(e: unknown) {
  if (e instanceof Problem) return e
  if (e instanceof z.ZodError || e instanceof SyntaxError)
    return new Problem(400, 'Invalid request. Check your input.')
  if (e instanceof OpenAI.APIConnectionTimeoutError)
    return new Problem(504, 'AI request timed out. Try again later.')
  if (e instanceof OpenAI.APIError) {
    if (e.status === 429)
      return new Problem(429, 'OpenAI usage or rate limit reached. Wait or check your API billing.')
    if (e.status === 401 || e.status === 403 || e.status === 404)
      return new Problem(503, 'Check the server OpenAI key and configured model access.')
    return new Problem(502, 'OpenAI could not process this request. Try again later.')
  }
  if (e instanceof MongoError)
    return new Problem(503, 'Database unavailable. Check the Atlas connection and access settings.')
  return new Problem(500, 'Request failed. Please try again.')
}
async function readForm(req: Request) {
  if (!req.headers.get('content-type')?.startsWith('multipart/form-data'))
    throw new Problem(415, 'Expected a file upload.')
  try {
    return await req.formData()
  } catch {
    throw new Problem(400, 'Invalid upload.')
  }
}
export function endpoint(handler: Handler) {
  return async (req: Request) => {
    try {
      const userId = await owner(),
        url = new URL(req.url)
      if (req.method !== 'GET') {
        const origin = req.headers.get('origin')
        const source = origin && URL.canParse(origin) ? new URL(origin) : null
        // Behind a proxy the internal request URL can differ from the browser-facing host.
        if (
          (origin !== null &&
            (!source ||
              source.origin !== origin ||
              source.host !== req.headers.get('host') ||
              !['https:', 'http:'].includes(source.protocol))) ||
          req.headers.get('sec-fetch-site') === 'cross-site'
        )
          throw new Problem(403, 'Use TerraDex directly.')
        const size = Number(req.headers.get('content-length'))
        if (!Number.isSafeInteger(size) || size < 0 || (size === 0 && req.method !== 'DELETE'))
          throw new Problem(411, 'Request length required.')
        const upload = ['/api/analyze', '/api/transcribe'].includes(url.pathname)
        if (size > (upload ? 3200000 : 24000)) throw new Problem(413, 'Request too large.')
        if (
          !upload &&
          req.method !== 'DELETE' &&
          req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
        )
          throw new Problem(415, 'Expected a JSON request.')
      }
      const { db } = await store.database()
      const id = url.pathname.replace(/\/$/, '').split('/').pop()!
      const data = await handler({ db, userId, req, url, id })
      const response = data instanceof Response ? data : Response.json(data)
      response.headers.set('Cache-Control', 'private, no-store')
      return response
    } catch (e) {
      const error = failure(e)
      return Response.json(
        { error: error.message },
        { status: error.status, headers: { 'Cache-Control': 'no-store' } },
      )
    }
  }
}
const requestKey = (req: Request) => idSchema.parse(req.headers.get('Idempotency-Key'))
export const analyze = endpoint(async ({ db, userId, req }) => {
  const form = await readForm(req)
  const bytes = await photo(form.get('image'))
  const focus = z.string().trim().min(1).max(160).nullable().parse(form.get('focus'))
  const loc = form.get('location')
  const position = loc ? locationSchema.parse(JSON.parse(String(loc))) : undefined
  ai.service()
  await store.charge(db, userId, 'analysisCount', requestKey(req))
  const s = await store.settings(db, userId)
  const result = await ai.identify(bytes, s, focus || undefined)
  if (!result.discovery) return result
  const sources =
    form.get('reference') === 'yes' ? await ai.reference(result.discovery.referenceTitle) : []
  return store.save(userId, result.discovery, bytes, s.language, sources, position)
})
export const chat = endpoint(async ({ db, userId, req }) => {
  const { id, question } = z
    .strictObject({ id: idSchema, question: z.string().trim().min(1).max(1400) })
    .parse(await req.json())
  const d = await store.get(db, userId, id)
  ai.service()
  await store.charge(db, userId, 'conversationCount', requestKey(req))
  const [s, messages] = await Promise.all([
    store.settings(db, userId),
    store.history(db, userId, id, 10),
  ])
  const answer = await ai.ask(d.analysis, messages, question, s)
  const pair = [
    { role: 'user' as const, text: question, language: s.language },
    { role: 'assistant' as const, text: answer, language: s.language },
  ]
  await store.append(db, userId, id, pair)
  return pair
})
export const compare = endpoint(async ({ db, userId, req }) => {
  const { left, right } = z
    .strictObject({ left: idSchema, right: idSchema })
    .refine((x) => x.left !== x.right)
    .parse(await req.json())
  const [a, b] = await Promise.all([store.get(db, userId, left), store.get(db, userId, right)])
  ai.service()
  await store.charge(db, userId, 'conversationCount', requestKey(req))
  return ai.compare(a.analysis, b.analysis, await store.settings(db, userId))
})
export const transcribe = endpoint(async ({ db, userId, req }) => {
  const { bytes, type, ext } = await recording((await readForm(req)).get('audio'))
  ai.service()
  await store.charge(db, userId, 'transcriptionCount', requestKey(req))
  return { text: await ai.transcribe(bytes, ext, type) }
})
export const discoveries = endpoint(async ({ db, userId, url }) =>
  store.list(db, userId, Object.fromEntries(url.searchParams)),
)
export const details = endpoint(async ({ db, userId, id }) => ({
  discovery: await store.get(db, userId, idSchema.parse(id)),
  messages: await store.history(db, userId, id),
}))
export const update = endpoint(async ({ db, userId, id, req }) => {
  const patch = z
    .strictObject({ notes: z.string().max(5000).optional(), isFavorite: z.boolean().optional() })
    .refine((x) => Object.keys(x).length)
    .parse(await req.json())
  const saved = await db.collection('discoveries').findOneAndUpdate(
    { userId, id: idSchema.parse(id) },
    { $set: { ...patch, updatedAt: new Date() } },
    {
      returnDocument: 'after',
      projection: {
        _id: 0,
        ...(patch.notes !== undefined && { notes: 1 }),
        ...(patch.isFavorite !== undefined && { isFavorite: 1 }),
      },
    },
  )
  if (!saved) throw new Problem(404, 'Discovery not found.')
  return saved
})
export const discard = endpoint(async ({ userId, id }) => {
  await store.remove(userId, idSchema.parse(id))
  return { deleted: true }
})
export const image = endpoint(async ({ db, userId, id }) => {
  const doc = await db.collection('discovery_images').findOne({ userId, id: idSchema.parse(id) })
  if (!doc) throw new Problem(404, 'Photograph not found.')
  return new Response(new Uint8Array(doc.compressedImageData.buffer), {
    headers: { 'Content-Type': 'image/jpeg', 'Cross-Origin-Resource-Policy': 'same-origin' },
  })
})
export const stats = endpoint(({ db, userId }) => store.stats(db, userId))
export const settings = endpoint(({ db, userId }) => store.settings(db, userId))
export const configure = endpoint(async ({ db, userId, req }) =>
  store.settings(db, userId, preferences.partial().parse(await req.json())),
)
export const health = endpoint(async ({ db }) => {
  await db.command({ ping: 1 })
  return {
    ok: !missing().length,
    missing: missing(),
    model: ai.model(),
    transcription: process.env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-transcribe',
  }
})
async function* exportRows(db: Db, userId: string) {
  const encoder = new TextEncoder()
  yield encoder.encode(
    '{"settings":' + JSON.stringify(await store.settings(db, userId)) + ',"discoveries":[',
  )
  const cursor = store.exportDiscoveries(db, userId)
  let comma = ''
  try {
    for await (const row of cursor) {
      yield encoder.encode(comma + JSON.stringify(row))
      comma = ','
    }
  } finally {
    await cursor.close()
  }
  yield encoder.encode(']}')
}
export const download = endpoint(async ({ db, userId }) => {
  const rows = exportRows(db, userId)
  return new Response(
    new ReadableStream({
      async pull(c) {
        const next = await rows.next()
        if (next.done) c.close()
        else c.enqueue(next.value)
      },
      async cancel() {
        await rows.return(undefined)
      },
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="terradex.json"',
      },
    },
  )
})
