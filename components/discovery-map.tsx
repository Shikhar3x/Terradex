import { useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { Analysis, Diagram, Settings } from '@/lib/schema'
import { traits, usableDiagram } from '@/lib/diagram'
import { categoryLabels, fieldStyle } from '@/lib/labels'
import { Sticker } from './stickers'
import styles from './discovery-map.module.css'

const icons: Record<Diagram['steps'][number]['icon'], string> = {
  spore: '🔬',
  sprout: '🌱',
  leaf: '🌿',
  flower: '🌸',
  fruit: '🍎',
  animal: '🐾',
  egg: '🥚',
  insect: '🐝',
  dna: '🧬',
  water: '💧',
  earth: '🌍',
  rock: '🪨',
  wind: '🌬️',
  cloud: '☁️',
  snow: '❄️',
  sun: '☀️',
  heat: '🔥',
  energy: '⚡',
  battery: '🔋',
  circuit: '💻',
  signal: '📡',
  gear: '⚙️',
  light: '💡',
  screen: '🖥️',
  sound: '🔊',
  tool: '🔧',
  material: '🧱',
  building: '🏛️',
  food: '🍲',
  time: '⏳',
  motion: '🛞',
  eye: '👁️',
  magnifier: '🔍',
}

function Process({ diagram, hindi }: { diagram: Diagram; hindi: boolean }) {
  const [index, select] = useState(0)
  const { steps } = diagram
  const active = steps[index]
  const last = index === steps.length - 1
  return (
    <>
      <div className={styles.sequence} role="group" aria-label={diagram.title}>
        {steps.map((step, i) => (
          <div key={step.label} className={styles.stage}>
            {i > 0 && (
              <span className={styles.connector} aria-hidden>
                <ChevronRight />
              </span>
            )}
            <button type="button" aria-pressed={index === i} onClick={() => select(i)}>
              <span className={styles.bubble} aria-hidden>
                {icons[step.icon]}
              </span>
              {step.label}
            </button>
          </div>
        ))}
      </div>
      <div className={styles.detail}>
        <div aria-live="polite" aria-atomic="true">
          <div className={styles.stepTitle}>
            <span>
              {index + 1} / {steps.length}
            </span>
            <h3>{active.label}</h3>
          </div>
          <p>{active.explanation}</p>
        </div>
        <button onClick={() => select(last ? 0 : index + 1)} className="more">
          {last ? (hindi ? 'फिर से देखें' : 'Start over') : hindi ? 'अगला चरण' : 'Next step'}
          <ArrowRight />
        </button>
      </div>
    </>
  )
}

type Props = { analysis: Analysis; language: Settings['language'] }

export function DiscoveryMap({ analysis, language }: Props) {
  const diagram = usableDiagram(analysis)
  const [showTraits, setTraits] = useState(false)
  const hindi = language === 'Hindi'
  const process = !showTraits && diagram
  return (
    <section
      className={styles.map}
      style={fieldStyle(categoryLabels[analysis.category])}
      aria-labelledby="diagram-heading"
      lang={hindi ? 'hi' : 'en'}
    >
      <div className={styles.header}>
        <h2 id="diagram-heading">{process ? process.title : hindi ? 'प्रमुख विशेषताएँ' : 'Key traits'}</h2>
        {diagram && (
          <div
            role="group"
            aria-label={hindi ? 'चित्र का प्रकार' : 'Diagram view'}
            className={styles.toggle}
          >
            <button aria-pressed={!showTraits} onClick={() => setTraits(false)}>
              {hindi ? 'प्रक्रिया' : 'Process'}
            </button>
            <button aria-pressed={showTraits} onClick={() => setTraits(true)}>
              {hindi ? 'विशेषताएँ' : 'Traits'}
            </button>
          </div>
        )}
      </div>
      {process ? (
        <Process diagram={process} hindi={hindi} />
      ) : (
        <div className={styles.tree}>
          <div className={styles.root}>
            <Sticker subject={analysis.category} />
            <h3>{analysis.name}</h3>
          </div>
          <dl className={styles.branches}>
            {traits(analysis, language).map(({ label, value }, i) => (
              <div key={i}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
