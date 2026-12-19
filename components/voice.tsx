'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { Mic, Square, Volume2, Pause, Play, RotateCcw, LoaderCircle } from 'lucide-react'
import { narrator, synthesize } from '@/lib/narrator'
import { takeNarration, openOutput, closeOutput } from '@/lib/scan-narration'
import { Button } from './ui/button'
import { Failure } from './common'
import { useGuide } from './shell'
import { api, message } from '@/lib/client'
import { stopStream } from '@/lib/camera'
import type { Settings } from '@/lib/schema'
type Language = Settings['language']
export function useVoices(language: Language) {
  const [voices, set] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    if (!window.speechSynthesis) return
    const update = () =>
      set(
        speechSynthesis
          .getVoices()
          .filter((v) => v.lang.toLowerCase().startsWith(language === 'Hindi' ? 'hi' : 'en')),
      )
    update()
    speechSynthesis.addEventListener('voiceschanged', update)
    return () => speechSynthesis.removeEventListener('voiceschanged', update)
  }, [language])
  return voices
}
// Only one voice may play at a time, including previews and conversation answers.
let stopActive: (() => void) | undefined
export function Player({
  text,
  language,
  id,
  preview,
}: {
  text: string
  language: Language
  id?: string
  preview?: Settings['voicePreferences']
}) {
  const { settings, ready } = useGuide()
  const pref = preview ?? settings.voicePreferences
  const voices = useVoices(language)
  const neural = narrator(pref.voice, language)
  const [state, change] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle')
  const [error, fail] = useState(''),
    [progress, update] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  const output = useRef<AudioContext | undefined>(undefined)
  const controller = useRef<AbortController | null>(null)
  const cached = useRef<{ text: string; model: string; blob: Blob } | null>(null)
  const stop = useCallback(function stopPlayback() {
    controller.current?.abort()
    controller.current = null
    closeOutput(output.current)
    output.current = undefined
    if (stopActive === stopPlayback) {
      stopActive = undefined
      window.speechSynthesis?.cancel()
    }
    const a = audio.current
    if (a) {
      a.onended = null
      a.onerror = null
      a.pause()
      URL.revokeObjectURL(a.src)
      audio.current = null
    }
    change('idle')
  }, [])
  const play = useCallback(
    async (prepared?: AudioContext) => {
      stopActive?.()
      stopActive = stop
      fail('')
      const ac = new AbortController()
      controller.current = ac
      function device() {
        closeOutput(output.current)
        output.current = undefined
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
          stop()
          fail('Audio playback is unavailable. You can still read the text.')
          return
        }
        const u = new SpeechSynthesisUtterance(text)
        u.lang = language === 'Hindi' ? 'hi-IN' : 'en-US'
        u.voice =
          voices.find((v) => v.voiceURI === pref.voice) ||
          voices.find((v) => /natural|enhanced|google|premium/i.test(v.name)) ||
          voices.find((v) => v.default) ||
          voices[0] ||
          null
        u.rate = pref.speed
        u.onend = () => {
          if (!ac.signal.aborted) stop()
        }
        u.onerror = (e) => {
          if (!ac.signal.aborted) {
            stop()
            if (e.error === 'not-allowed') fail('Your browser needs a tap. Tap Listen to start.')
            else if (!['interrupted', 'canceled'].includes(e.error))
              fail('Check your device voices and tap Listen again.')
          }
        }
        change('playing')
        try {
          speechSynthesis.speak(u)
        } catch {
          stop()
          fail('Your browser could not speak. Tap Listen to try again.')
        }
      }
      if (!neural) {
        closeOutput(prepared)
        device()
        return
      }
      output.current = prepared
      change('loading')
      update('Preparing voice…')
      const model = neural.model
      let blob: Blob
      try {
        const saved = cached.current
        blob =
          saved && saved.model === model && saved.text === text
            ? saved.blob
            : await synthesize(text, model, ac.signal, update)
      } catch {
        if (ac.signal.aborted) return
        fail('Piper couldn’t load. Using a device voice.')
        device()
        return
      }
      if (ac.signal.aborted) return
      cached.current = { text, model, blob }
      // Prefer the output activated by the scan tap even when synthesis took several seconds.
      if (prepared?.state === 'running') {
        try {
          const buffer = await prepared.decodeAudioData(await blob.arrayBuffer())
          if (ac.signal.aborted) return
          if (prepared.state === 'running') {
            const source = prepared.createBufferSource()
            source.buffer = buffer
            source.playbackRate.value = pref.speed
            source.connect(prepared.destination)
            source.onended = () => {
              if (!ac.signal.aborted) stop()
            }
            source.start()
            change('playing')
            return
          }
        } catch {
          if (ac.signal.aborted) return
        }
      }
      closeOutput(prepared)
      output.current = undefined
      const a = new Audio(URL.createObjectURL(blob))
      audio.current = a
      a.playbackRate = pref.speed
      a.onended = stop
      const fallback = () => {
        if (ac.signal.aborted || audio.current !== a) return
        a.onended = null
        a.onerror = null
        a.pause()
        URL.revokeObjectURL(a.src)
        audio.current = null
        fail('Piper could not play. Using a device voice.')
        device()
      }
      a.onerror = fallback
      try {
        await a.play()
        if (!ac.signal.aborted && audio.current === a) change('playing')
      } catch {
        fallback()
      }
    },
    [text, language, neural, pref, voices, stop],
  )
  useEffect(() => {
    if (!id || !ready) return
    function start() {
      if (document.hidden || !id) return
      const request = takeNarration(id)
      if (!request) return
      if (pref.automatic && !controller.current) void play(request.output)
      else closeOutput(request.output)
    }
    // A queued task survives React's development effect check without playing twice.
    const timer = setTimeout(start, 0)
    document.addEventListener('visibilitychange', start)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', start)
    }
  }, [id, ready, pref.automatic, play])
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [stop])
  function listen() {
    if (id) closeOutput(takeNarration(id)?.output)
    void play(neural ? openOutput() : undefined)
  }
  async function toggle() {
    const a = audio.current
    const context = output.current
    const current = controller.current
    const pause = state === 'playing'
    try {
      if (context) await (pause ? context.suspend() : context.resume())
      else if (a) {
        if (pause) a.pause()
        else await a.play()
      } else if (pause) window.speechSynthesis?.pause()
      else window.speechSynthesis?.resume()
      if (current && controller.current === current) change(pause ? 'paused' : 'playing')
    } catch {
      if (controller.current !== current) return
      stop()
      fail('Tap Listen to restart.')
    }
  }
  return (
    <div className={id || preview ? 'player' : 'answerPlayer'}>
      <div className="actions wrapline">
        {state === 'idle' ? (
          <Button
            variant={id || preview ? 'default' : 'ghost'}
            size={id || preview ? 'default' : 'sm'}
            onClick={listen}
          >
            <Volume2 />
            {preview ? 'Preview voice' : 'Listen'}
          </Button>
        ) : (
          <>
            {state === 'loading' ? (
              <span className="actions" role="status">
                <LoaderCircle className="animate-spin" size={18} />
                {progress}
              </span>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={toggle}>
                  {state === 'playing' ? (
                    <>
                      <Pause />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play />
                      Resume
                    </>
                  )}
                </Button>
                <Button variant="outline" size="icon" aria-label="Replay" onClick={listen}>
                  <RotateCcw />
                </Button>
              </>
            )}
            <Button variant="outline" size="icon" aria-label="Stop" onClick={stop}>
              <Square />
            </Button>
          </>
        )}
        {(id || preview) && (
          <small>
            {neural?.name ?? language} · {pref.speed}×
          </small>
        )}
      </div>
      {error && <Failure error={error} />}
    </div>
  )
}
export function Recorder({
  transcript,
  disabled,
  onBusy,
}: {
  transcript: (s: string) => void
  disabled: boolean
  onBusy: (b: boolean) => void
}) {
  const [state, set] = useState('idle'),
    [error, fail] = useState('')
  const recorder = useRef<MediaRecorder | null>(null),
    ticket = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    function cancel() {
      ticket.current++
      clearTimeout(timer.current)
      const r = recorder.current
      if (r) {
        r.onstop = null
        if (r.state !== 'inactive') r.stop()
        stopStream(r.stream)
        recorder.current = null
      }
      set('idle')
      onBusy(false)
    }
    function hide() {
      if (document.hidden) cancel()
    }
    window.addEventListener('pagehide', cancel)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', cancel)
      document.removeEventListener('visibilitychange', hide)
      cancel()
    }
  }, [onBusy])
  async function record() {
    if (state === 'recording') {
      recorder.current?.stop()
      return
    }
    const run = ++ticket.current
    let stream: MediaStream | undefined
    set('waiting')
    onBusy(true)
    fail('')
    try {
      const mimeType = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((m) =>
        window.MediaRecorder?.isTypeSupported(m),
      )
      if (!mimeType || !navigator.mediaDevices) throw Error()
      stopActive?.()
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (ticket.current !== run || document.hidden) {
        stopStream(stream)
        return
      }
      const r = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 }),
        parts: Blob[] = []
      recorder.current = r
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = async () => {
        clearTimeout(timer.current)
        stopStream(r.stream)
        recorder.current = null
        if (run !== ticket.current) return
        set('waiting')
        try {
          const data = new FormData()
          data.append('audio', new Blob(parts, { type: mimeType }), 'voice.' + mimeType.slice(6))
          const result = await api<{ text: string }>('transcribe', 'POST', data)
          if (run === ticket.current) transcript(result.text)
        } catch (e) {
          if (run === ticket.current) fail(message(e))
        } finally {
          if (run === ticket.current) {
            set('idle')
            onBusy(false)
          }
        }
      }
      r.start()
      set('recording')
      timer.current = setTimeout(() => {
        if (r.state === 'recording') r.stop()
      }, 30000)
    } catch {
      stopStream(stream)
      set('idle')
      onBusy(false)
      fail('Microphone unavailable. You can still type.')
    }
  }
  return (
    <div>
      <Button
        variant="outline"
        disabled={disabled || state === 'waiting'}
        size="icon"
        aria-label={state === 'recording' ? 'Stop and transcribe' : 'Record question'}
        onClick={record}
      >
        {state === 'waiting' ? (
          <LoaderCircle className="animate-spin" />
        ) : state === 'recording' ? (
          <Square color="red" />
        ) : (
          <Mic />
        )}
      </Button>
      {error && <Failure error={error} />}
    </div>
  )
}
