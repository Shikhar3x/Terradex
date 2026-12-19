import { expect, it } from 'vitest'
import { usableDiagram, traits } from '../lib/diagram'
import { identification, categories, elements } from '../lib/schema'
import { categoryLabels, typeLabels } from '../lib/labels'
import { specimen } from './fixture'

it('uses a complete diagram only for sufficiently clear identifications', () => {
  const diagram = specimen.diagram!
  expect(usableDiagram(specimen)).toEqual(diagram)
  expect(usableDiagram({ ...specimen, identificationCertainty: 'low' })).toBeNull()
  expect(usableDiagram({ ...specimen, diagram: null })).toBeNull()
  for (const steps of [
    diagram.steps.slice(0, 2),
    [...diagram.steps, diagram.steps[0]],
    diagram.steps.map(() => diagram.steps[0]),
    diagram.steps.map((step) => ({ ...step, explanation: ' ' })),
  ]) {
    expect(usableDiagram({ ...specimen, diagram: { ...diagram, steps } })).toBeNull()
  }
  expect(
    identification.safeParse({ ...specimen, diagram: { ...diagram, steps: [{ icon: 'invalid' }] } })
      .success,
  ).toBe(false)
})

it('uses saved traits or existing classification and description for sparse discoveries', () => {
  expect(traits(specimen, 'English')).toContainEqual(specimen.facts[0])
  const sparse = { ...specimen, diagram: null, scientificName: null, facts: [] }
  expect(traits(sparse, 'Hindi')).toEqual([
    { label: 'श्रेणी', value: 'Plants · Ferns' },
    { label: 'पहचान', value: specimen.description },
  ])
})

it('assigns a unique fill and border to every category and every type', () => {
  for (const labels of [categories.map((c) => categoryLabels[c]), elements.map((t) => typeLabels[t])]) {
    expect(new Set(labels.map((l) => l.fill)).size).toBe(labels.length)
    expect(new Set(labels.map((l) => l.edge)).size).toBe(labels.length)
  }
})
