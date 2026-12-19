import { expect, it, vi } from 'vitest'
import { clearNarrationUnless, queueNarration, takeNarration } from '../lib/scan-narration'

it('passes a scan output to the matching discovery just once', () => {
  queueNarration('new')
  expect(takeNarration('old')).toBeUndefined()
  clearNarrationUnless('/discovery/new')
  expect(takeNarration('new')?.id).toBe('new')
  expect(takeNarration('new')).toBeUndefined()
})

it('closes unclaimed outputs on navigation, replacement or expiry', () => {
  vi.useFakeTimers()
  const close = vi.fn().mockResolvedValue(undefined)
  const audio = { close } as unknown as AudioContext
  try {
    queueNarration('old', audio)
    queueNarration('new', audio)
    clearNarrationUnless('/collection')
    expect(takeNarration('new')).toBeUndefined()
    queueNarration('late', audio)
    vi.advanceTimersByTime(90000)
    expect(takeNarration('late')).toBeUndefined()
    expect(close).toHaveBeenCalledTimes(3)
  } finally {
    clearNarrationUnless()
    vi.useRealTimers()
  }
})
