import type { Analysis } from './schema'

export function usableDiagram({ diagram, identificationCertainty }: Analysis) {
  if (!diagram || !['medium', 'high'].includes(identificationCertainty)) return null
  const { title, steps } = diagram
  if (!title.trim() || title.length > 90 || steps.length < 3 || steps.length > 4) return null
  const labels = new Set<string>()
  for (const { label, explanation } of steps) {
    const key = label.trim().toLowerCase()
    if (!key || labels.has(key) || label.length > 40 || !explanation.trim() || explanation.length > 400)
      return null
    labels.add(key)
  }
  return diagram
}

export function traits(a: Analysis, language: 'English' | 'Hindi') {
  const facts = a.facts.filter(({ label, value }) => label.trim() && value.trim())
  if (facts.length >= 2) return facts
  const hindi = language === 'Hindi'
  return [
    {
      label: hindi ? 'श्रेणी' : 'Category',
      value: [a.category, a.subcategory].filter(Boolean).join(' · '),
    },
    ...(a.scientificName
      ? [{ label: hindi ? 'वैज्ञानिक नाम' : 'Scientific name', value: a.scientificName }]
      : []),
    ...facts,
    ...(!facts.length ? [{ label: hindi ? 'पहचान' : 'Key features', value: a.description }] : []),
  ]
}
