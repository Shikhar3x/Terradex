import { MongoClient, Binary, ObjectId, type Db, type Document } from 'mongodb'
import { z } from 'zod'
import {
  categories,
  defaults,
  elements,
  limits,
  preferences,
  type Analysis,
  type Discovery,
  type Settings,
  type Message,
} from './schema'
import { Problem } from './access'

async function connect() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Problem(503, 'MONGODB_URI is missing. Connect MongoDB Atlas first.')
  const client = new MongoClient(uri, {
    maxPoolSize: 8,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    socketTimeoutMS: 18000,
    waitQueueTimeoutMS: 8000,
  })
  try {
    const db = client.db(process.env.MONGODB_DB_NAME || 'terradex')
    const ds = db.collection('discoveries')
    await Promise.all([
      db.collection('users').createIndex({ clerkUserId: 1 }, { unique: true }),
      ds.createIndex({ userId: 1, id: 1 }, { unique: true }),
      ds.createIndex({ userId: 1, createdAt: -1 }),
      ds.createIndex({ userId: 1, _id: -1 }),
      ds.createIndex({ userId: 1, isFavorite: 1, _id: -1 }),
      ds.createIndex({ userId: 1, category: 1, _id: -1 }),
      ds.createIndex({ userId: 1, types: 1, _id: -1 }),
      ds.createIndex({ userId: 1, name: 1 }),
      ds.createIndex({ userId: 1, scientificName: 1 }),
      db.collection('discovery_images').createIndex({ userId: 1, id: 1 }, { unique: true }),
      db.collection('discovery_images').createIndex({ userId: 1, discoveryId: 1 }, { unique: true }),
      db.collection('conversations').createIndex({ userId: 1, discoveryId: 1 }, { unique: true }),
      db.collection('usage').createIndex({ userId: 1, date: 1 }, { unique: true }),
      db.collection('usage').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    ])
    return { db, client }
  } catch (e) {
    await client.close()
    throw e
  }
}
const shared = globalThis as typeof globalThis & { terraConnection?: ReturnType<typeof connect> }
export async function database() {
  return (shared.terraConnection ??= connect().catch((e) => {
    shared.terraConnection = undefined
    throw e
  }))
}
const today = () => new Date().toISOString().slice(0, 10)
const counts = { analysisCount: 0, conversationCount: 0, transcriptionCount: 0 }
export async function charge(db: Db, userId: string, kind: keyof typeof limits, requestId: string) {
  const key = { userId, date: today() },
    bucket = db.collection<
      typeof counts & { requests: string[]; userId: string; date: string; expires: Date }
    >('usage')
  await bucket.updateOne(
    key,
    { $setOnInsert: { ...counts, requests: [], expires: new Date(Date.now() + 7 * 86400000) } },
    { upsert: true },
  )
  const result = await bucket.updateOne(
    { ...key, [kind]: { $lt: limits[kind] }, requests: { $ne: requestId } },
    { $inc: { [kind]: 1 }, $push: { requests: requestId } },
  )
  if (!result.modifiedCount)
    throw new Problem(
      429,
      'Duplicate request or daily limit reached. Check Profile for usage. Limits reset at midnight UTC.',
    )
}
export async function settings(db: Db, clerkUserId: string, patch?: Partial<Settings>) {
  const initial: Partial<Settings> = { ...defaults }
  for (const key of Object.keys(patch || []) as (keyof Settings)[]) delete initial[key]
  const now = new Date()
  const doc = await db.collection('users').findOneAndUpdate(
    { clerkUserId },
    {
      $setOnInsert: { ...initial, createdAt: now, ...(!patch && { updatedAt: now }) },
      ...(patch && { $set: { ...patch, updatedAt: now } }),
    },
    {
      upsert: true,
      returnDocument: 'after',
      projection: { _id: 0, language: 1, theme: 1, voicePreferences: 1, explanationMode: 1 },
    },
  )
  return preferences.parse(doc)
}
export async function stats(db: Db, userId: string) {
  const d = db.collection('discoveries')
  const [total, favorites, cats, usage] = await Promise.all([
    d.countDocuments({ userId }),
    d.countDocuments({ userId, isFavorite: true }),
    d.distinct('category', { userId }),
    db
      .collection('usage')
      .findOne(
        { userId, date: today() },
        { projection: { analysisCount: 1, conversationCount: 1, transcriptionCount: 1, _id: 0 } },
      ),
  ])
  return { total, favorites, categories: cats.length, usage: usage || counts }
}
export const query = z.object({
  q: z.string().trim().max(90).optional(),
  category: z.enum(categories).optional(),
  type: z.enum(elements).optional(),
  favorite: z.literal('1').optional(),
  limit: z.coerce.number().int().min(1).max(40).default(16),
  cursor: z
    .string()
    .regex(/^[0-9a-f]{24}$/)
    .optional(),
})
export async function list(db: Db, userId: string, input: unknown) {
  const { q, category, type, favorite, cursor, limit } = query.parse(input)
  const filter: Document = { userId }
  if (category) filter.category = category
  if (type) filter.types = type
  if (favorite) filter.isFavorite = true
  if (cursor) filter._id = { $lt: new ObjectId(cursor) }
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = ['name', 'scientificName', 'category', 'subcategory'].map((k) => ({ [k]: rx }))
  }
  const docs = await db
    .collection('discoveries')
    .find(filter, {
      projection: {
        id: 1,
        name: 1,
        scientificName: 1,
        category: 1,
        subcategory: 1,
        types: 1,
        imageId: 1,
        isFavorite: 1,
        identificationCertainty: 1,
        createdAt: 1,
      },
    })
    .sort({ _id: -1 })
    .limit(limit + 1)
    .toArray()
  const next = docs.length > limit ? docs[limit - 1]._id.toHexString() : null
  return {
    items: docs
      .slice(0, limit)
      .map(({ _id, ...item }) => ({ ...item, id: item.id ?? _id.toHexString() })),
    next,
  }
}
export async function save(
  userId: string,
  a: Analysis,
  bytes: Buffer,
  language: Settings['language'],
  sources: Discovery['sources'],
  optionalLocation?: Discovery['optionalLocation'],
) {
  const { db, client } = await database()
  const { name, scientificName, category, subcategory, types, identificationCertainty, narration } = a
  const id = crypto.randomUUID(),
    imageId = crypto.randomUUID(),
    createdAt = new Date()
  await client.withSession((s) =>
    s.withTransaction(async () => {
      await db.collection('discoveries').insertOne(
        {
          userId,
          id,
          name,
          scientificName,
          category,
          subcategory,
          types,
          imageId,
          identificationCertainty,
          analysis: a,
          narration,
          language,
          sources,
          notes: '',
          isFavorite: false,
          ...(optionalLocation ? { optionalLocation } : {}),
          createdAt,
          updatedAt: createdAt,
        },
        { session: s },
      )
      await db.collection('discovery_images').insertOne(
        {
          userId,
          id: imageId,
          discoveryId: id,
          compressedImageData: new Binary(bytes),
          mimeType: 'image/jpeg',
          createdAt,
        },
        { session: s },
      )
      await db.collection('conversations').insertOne(
        {
          userId,
          id: crypto.randomUUID(),
          discoveryId: id,
          messages: [],
          createdAt,
          updatedAt: createdAt,
        },
        { session: s },
      )
    }),
  )
  return { id }
}
export async function get(db: Db, userId: string, id: string) {
  const d = await db
    .collection('discoveries')
    .findOne({ userId, id }, { projection: { userId: 0, _id: 0 } })
  if (!d) throw new Problem(404, 'Discovery not found.')
  return d as unknown as Discovery
}
export async function history(db: Db, userId: string, discoveryId: string, n = 100) {
  const c = await db
    .collection('conversations')
    .findOne({ userId, discoveryId }, { projection: { messages: { $slice: -n } } })
  return (c?.messages || []) as Message[]
}
// Stream one owner-scoped query rather than fetching a conversation for each row.
export function exportDiscoveries(db: Db, userId: string) {
  return db.collection('discoveries').aggregate(
    [
      { $match: { userId } },
      { $sort: { _id: -1 } },
      {
        $lookup: {
          from: 'conversations',
          let: { discovery: '$id' },
          pipeline: [
            { $match: { userId, $expr: { $eq: ['$discoveryId', '$$discovery'] } } },
            { $project: { _id: 0, messages: { $slice: ['$messages', -100] } } },
            { $limit: 1 },
          ],
          as: 'conversation',
        },
      },
      { $set: { messages: { $ifNull: [{ $first: '$conversation.messages' }, []] } } },
      { $project: { _id: 0, userId: 0, conversation: 0 } },
    ],
    { batchSize: 30 },
  )
}
export async function append(db: Db, userId: string, discoveryId: string, messages: Message[]) {
  const result = await db
    .collection<{ userId: string; discoveryId: string; messages: Message[]; updatedAt: Date }>(
      'conversations',
    )
    .updateOne(
      { userId, discoveryId },
      { $push: { messages: { $each: messages, $slice: -100 } }, $set: { updatedAt: new Date() } },
    )
  if (!result.matchedCount) throw new Problem(404, 'Discovery was removed.')
}
export async function remove(userId: string, id: string) {
  const { db, client } = await database()
  await client.withSession((s) =>
    s.withTransaction(async () => {
      const result = await db.collection('discoveries').deleteOne({ userId, id }, { session: s })
      if (!result.deletedCount) throw new Problem(404, 'Discovery not found.')
      for (const key of ['discovery_images', 'conversations'])
        await db.collection(key).deleteMany({ userId, discoveryId: id }, { session: s })
    }),
  )
}
