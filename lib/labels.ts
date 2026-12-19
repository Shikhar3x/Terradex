import type { CSSProperties } from 'react'
import type { Entry } from './schema'

type Field = { emoji: string; fill: string; edge: string }
export const categoryLabels: Record<Entry['category'], Field> = {
  Plants: { emoji: '🌱', fill: '#a7ef99', edge: '#23712c' },
  Animals: { emoji: '🐾', fill: '#ffcc95', edge: '#904615' },
  Minerals: { emoji: '💎', fill: '#d8c4ff', edge: '#6f3faa' },
  Food: { emoji: '🍎', fill: '#ffb2b0', edge: '#ac3041' },
  Technology: { emoji: '💻', fill: '#babfff', edge: '#3e45b8' },
  Architecture: { emoji: '🏛️', fill: '#ffd59e', edge: '#a35920' },
  Insects: { emoji: '🐞', fill: '#ffadc8', edge: '#aa275c' },
  Nature: { emoji: '🌳', fill: '#94ebcf', edge: '#127257' },
  Fungi: { emoji: '🍄', fill: '#ffb597', edge: '#a13723' },
  Materials: { emoji: '🧱', fill: '#ecc4ac', edge: '#874434' },
  Vehicles: { emoji: '🚗', fill: '#a1dcff', edge: '#11649e' },
  Artifacts: { emoji: '🏺', fill: '#ffdc88', edge: '#94500e' },
  Everyday: { emoji: '🎒', fill: '#ffbdf1', edge: '#963b8b' },
  Other: { emoji: '🔎', fill: '#d7dfe9', edge: '#565c75' },
}

export const typeLabels: Record<Entry['types'][number], Field & { meaning: string }> = {
  Aqua: { emoji: '💧', fill: '#89d5ff', edge: '#0366b9', meaning: 'Water' },
  Pyro: { emoji: '🔥', fill: '#ffab55', edge: '#b63b00', meaning: 'Fire and heat' },
  Flora: { emoji: '🌿', fill: '#97ed89', edge: '#20712c', meaning: 'Plant life' },
  Aero: { emoji: '🌬️', fill: '#8feedf', edge: '#007064', meaning: 'Air and wind' },
  Terra: { emoji: '⛰️', fill: '#e3b689', edge: '#87491c', meaning: 'Earth and minerals' },
  Metal: { emoji: '⚙️', fill: '#bac9dd', edge: '#465970', meaning: 'Metallic materials' },
  Volt: { emoji: '⚡', fill: '#ffe347', edge: '#916500', meaning: 'Electricity and electronics' },
  Bio: { emoji: '🧬', fill: '#ffadd2', edge: '#a52662', meaning: 'Biological life' },
  Cryo: { emoji: '❄️', fill: '#bff6ff', edge: '#007993', meaning: 'Ice and cold' },
  Cosmic: { emoji: '🪐', fill: '#c4acff', edge: '#5630aa', meaning: 'Space' },
  Synth: { emoji: '🧩', fill: '#e6b6ff', edge: '#8237ac', meaning: 'Artificial materials' },
  Lumen: { emoji: '☀️', fill: '#ffcb73', edge: '#a05400', meaning: 'Light' },
  Vapor: { emoji: '☁️', fill: '#d7defc', edge: '#526593', meaning: 'Gases and vapor' },
  Mythic: { emoji: '🐉', fill: '#f598f9', edge: '#91218b', meaning: 'Mythology and folklore' },
  Unknown: { emoji: '❓', fill: '#e2e3e6', edge: '#555662', meaning: 'Unidentified' },
}

export function fieldStyle({ fill, edge }: Field) {
  return { '--field-fill': fill, '--field-edge': edge } as CSSProperties
}
