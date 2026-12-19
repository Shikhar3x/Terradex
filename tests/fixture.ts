import type { Analysis, Discovery } from '../lib/schema'
export const specimen: Analysis = {
  name: 'Fern',
  scientificName: 'Polypodiopsida',
  category: 'Plants',
  subcategory: 'Ferns',
  identificationCertainty: 'medium',
  description: 'A fern with divided leaves.',
  explanation: 'This fern reproduces by spores.',
  types: ['Flora', 'Bio'],
  facts: [{ label: 'Reproduction', value: 'Spores' }],
  diagram: {
    title: 'How a fern reproduces',
    steps: [
      {
        icon: 'wind',
        label: 'Spore release',
        explanation: 'A mature fern releases tiny spores that can travel on the wind.',
      },
      {
        icon: 'sprout',
        label: 'New growth',
        explanation: 'On a damp surface, a spore can grow into a tiny plant called a gametophyte.',
      },
      {
        icon: 'water',
        label: 'Fertilization',
        explanation: 'A thin film of water lets sperm swim to an egg.',
      },
      {
        icon: 'leaf',
        label: 'Young fern',
        explanation: 'The fertilized egg grows into a young fern with roots and fronds.',
      },
    ],
  },
  interestingFacts: ['Ferns have fronds.'],
  hazards: null,
  alternatives: [],
  questions: ['Where does it grow?'],
  related: ['Moss'],
  narration: 'A fern is a vascular plant.',
  referenceTitle: 'Fern',
}
export const fixture: Discovery = {
  ...specimen,
  id: 'd08da482-e97d-4464-90f1-c04beb567890',
  analysis: specimen,
  language: 'English',
  notes: '',
  imageId: '2418d454-5bd0-4ca6-9085-431da48c96ca',
  sources: [],
  isFavorite: false,
  createdAt: '2026-09-09T00:00:00.000Z',
}
