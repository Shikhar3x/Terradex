// Keep the output opened by the user's tap alive across the Next.js route transition.
// The handoff belongs to this tab and expires without persisting any discovery data.
type Pending = { id: string; output?: AudioContext; timer: ReturnType<typeof setTimeout> }
let pending: Pending | undefined

export function openOutput() {
  try {
    const output = new AudioContext()
    void output.resume().catch(() => {})
    return output
  } catch {
    // Browsers without Web Audio can still play an audio element or use device speech.
    return undefined
  }
}

export function closeOutput(output?: AudioContext) {
  if (output && output.state !== 'closed') void output.close().catch(() => {})
}

export function clearNarrationUnless(path?: string) {
  if (!pending || path === '/discovery/' + pending.id) return
  clearTimeout(pending.timer)
  closeOutput(pending.output)
  pending = undefined
}

export function queueNarration(id: string, output?: AudioContext) {
  clearNarrationUnless()
  pending = { id, output, timer: setTimeout(clearNarrationUnless, 90000) }
}

export function takeNarration(id: string) {
  if (pending?.id !== id) return
  const request = pending
  pending = undefined
  clearTimeout(request.timer)
  return request
}
