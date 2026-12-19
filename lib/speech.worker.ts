import { TtsSession } from '@mintplex-labs/piper-tts-web'

// Each worker owns exactly one Piper model. Only public model files are downloaded.
const base = new URL('/voice/', self.location.origin).href
let session: Promise<TtsSession> | undefined
self.onmessage = async ({
  data,
}: {
  data: { voiceId: 'en_US-lessac-medium' | 'en_US-ryan-medium'; text?: string }
}) => {
  try {
    session ??= TtsSession.create({
      voiceId: data.voiceId,
      wasmPaths: {
        onnxWasm: base,
        piperData: base + 'piper_phonemize.data',
        piperWasm: base + 'piper_phonemize.wasm',
      },
      progress: ({ url, loaded, total }) => {
        self.postMessage({
          progress: url.startsWith('tts:')
            ? 'Preparing voice…'
            : total
              ? 'Loading voice ' + Math.floor((loaded * 100) / total) + '%'
              : 'Loading voice…',
        })
      },
    })
    const voice = await session
    if (!data.text) return
    const blob = await voice.predict(data.text)
    if (blob.size < 100) throw Error()
    self.postMessage({ blob })
  } catch {
    session = undefined
    if (data.text) self.postMessage({ error: true })
  }
}
