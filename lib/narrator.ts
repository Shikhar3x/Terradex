export const narrators = [
  { value: 'piper:lessac', name: 'Piper · Lessac', model: 'en_US-lessac-medium' },
  { value: 'piper:ryan', name: 'Piper · Ryan', model: 'en_US-ryan-medium' },
] as const
export function narrator(voice: string, language: string) {
  if (language !== 'English') return
  return narrators.find((v) => v.value === (voice || narrators[0].value))
}

let worker: Worker | undefined
let model = ''
let idle: ReturnType<typeof setTimeout> | undefined
function dispose() {
  clearTimeout(idle)
  worker?.terminate()
  worker = undefined
}
function getWorker(voiceId: string) {
  clearTimeout(idle)
  if (model !== voiceId) dispose()
  model = voiceId
  return (worker ??= new Worker('/voice/piper.js', { type: 'module' }))
}

// Start the public model download while the photo is being identified.
export function prepareNarrator(voiceId: string) {
  try {
    const active = getWorker(voiceId)
    active.onerror = dispose
    active.postMessage({ voiceId })
    idle = setTimeout(dispose, 120000)
  } catch {
    // The player will try again and can fall back to device speech.
    dispose()
  }
}
export function synthesize(
  text: string,
  voiceId: string,
  signal: AbortSignal,
  progress: (msg: string) => void,
) {
  return new Promise<Blob>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const active = getWorker(voiceId)
    const timeout = setTimeout(cancel, 120000)
    function cleanup() {
      clearTimeout(timeout)
      active.onerror = null
      active.onmessage = null
      signal.removeEventListener('abort', cancel)
    }
    function cancel() {
      cleanup()
      dispose()
      reject(Error('Voice unavailable'))
    }
    signal.addEventListener('abort', cancel, { once: true })
    active.onerror = cancel
    active.onmessage = ({ data }) => {
      if (data.progress) return progress(data.progress)
      if (data.error || !(data.blob instanceof Blob)) return cancel()
      cleanup()
      idle = setTimeout(dispose, 90000)
      resolve(data.blob)
    }
    active.postMessage({ voiceId, text })
  })
}
