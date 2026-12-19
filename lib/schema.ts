import { z } from 'zod'
export const categories = [
  'Plants',
  'Animals',
  'Minerals',
  'Food',
  'Technology',
  'Architecture',
  'Insects',
  'Nature',
  'Fungi',
  'Materials',
  'Vehicles',
  'Artifacts',
  'Everyday',
  'Other',
] as const
export const elements = [
  'Aqua',
  'Pyro',
  'Flora',
  'Aero',
  'Terra',
  'Metal',
  'Volt',
  'Bio',
  'Cryo',
  'Cosmic',
  'Synth',
  'Lumen',
  'Vapor',
  'Mythic',
  'Unknown',
] as const
export const modes = ['Quick', 'Explorer', 'Scientist'] as const
export const languages = ['English', 'Hindi'] as const
export const preferences = z.strictObject({
  language: z.enum(languages),
  explanationMode: z.enum(modes),
  theme: z.enum(['Light', 'Dark', 'System']),
  voicePreferences: z.strictObject({
    automatic: z.boolean(),
    speed: z.number().min(0.6).max(1.6),
    voice: z.string().max(240),
  }),
})
export type Settings = z.infer<typeof preferences>
export const defaults: Settings = {
  language: 'English',
  explanationMode: 'Explorer',
  theme: 'Light',
  voicePreferences: { automatic: true, speed: 1, voice: '' },
}
export const limits = { analysisCount: 30, conversationCount: 80, transcriptionCount: 25 }
const diagram = z.object({
  title: z.string(),
  steps: z.array(
    z.object({
      label: z.string(),
      explanation: z.string(),
      icon: z.enum([
        'spore',
        'sprout',
        'leaf',
        'flower',
        'fruit',
        'animal',
        'egg',
        'insect',
        'dna',
        'water',
        'earth',
        'rock',
        'wind',
        'cloud',
        'snow',
        'sun',
        'heat',
        'energy',
        'battery',
        'circuit',
        'signal',
        'gear',
        'light',
        'screen',
        'sound',
        'tool',
        'material',
        'building',
        'food',
        'time',
        'motion',
        'eye',
        'magnifier',
      ]),
    }),
  ),
})
export type Diagram = z.infer<typeof diagram>
export const identification = z.object({
  name: z.string(),
  scientificName: z.string().nullable(),
  category: z.enum(categories),
  subcategory: z.string().nullable(),
  types: z.array(z.enum(elements)),
  identificationCertainty: z.enum(['high', 'medium', 'low', 'unknown']),
  alternatives: z.array(z.string()),
  description: z.string(),
  explanation: z.string(),
  facts: z.array(z.object({ label: z.string(), value: z.string() })),
  diagram: diagram.nullable(),
  interestingFacts: z.array(z.string()),
  hazards: z.string().nullable(),
  related: z.array(z.string()),
  questions: z.array(z.string()),
  narration: z.string(),
  referenceTitle: z.string().nullable(),
})
export const resultSchema = z.object({
  objects: z.array(z.string()),
  discovery: identification.nullable(),
  clarification: z.string().nullable(),
})
export const comparison = z.object({
  summary: z.string(),
  rows: z.array(z.object({ property: z.string(), left: z.string(), right: z.string() })),
})
export type Comparison = z.infer<typeof comparison>
export type Analysis = z.infer<typeof identification>
export type Entry = Pick<
  Analysis,
  'name' | 'scientificName' | 'category' | 'subcategory' | 'types' | 'identificationCertainty'
> & { id: string; imageId: string; createdAt: string; isFavorite: boolean }
export type Message = { role: 'user' | 'assistant'; text: string; language: Settings['language'] }
export type Discovery = Entry & {
  analysis: Analysis
  sources: { title: string; url: string }[]
  notes: string
  narration: string
  language: Settings['language']
  optionalLocation?: { latitude: number; longitude: number }
}
export type Stats = { total: number; favorites: number; categories: number; usage: typeof limits }
export type Listing = { items: Entry[]; next: string | null }
export const idSchema = z.uuid()
export const approximateCoordinate = (value: number) => Number(value.toFixed(3))
export const locationSchema = z.strictObject({
  latitude: z.number().min(-90).max(90).transform(approximateCoordinate),
  longitude: z.number().min(-180).max(180).transform(approximateCoordinate),
})
export const imageLimit = 1800000
export const audioLimit = 3000000
