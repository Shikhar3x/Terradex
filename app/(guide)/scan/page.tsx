'use client'
import { useState, useEffect, useRef, type PointerEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { motion, MotionConfig } from 'motion/react'
import { Camera, SwitchCamera, ImagePlus, ScanLine, Crop, RotateCcw, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Failure } from '@/components/common'
import { Loading } from '@/components/loading'
import { useGuide } from '@/components/shell'
import { narrator, prepareNarrator } from '@/lib/narrator'
import { openOutput, closeOutput, queueNarration } from '@/lib/scan-narration'
import { Sticker } from '@/components/stickers'
import { api, message } from '@/lib/client'
import { compress, locate, stopStream, type Area } from '@/lib/camera'
function CameraView({ onCapture }: { onCapture: (input: HTMLVideoElement) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [front, flip] = useState(false),
    [ready, set] = useState(false),
    [problem, fail] = useState(''),
    [nonce, retry] = useState(0)
  useEffect(() => {
    let stream: MediaStream | undefined,
      closed = false,
      ticket = 0
    const view = video.current!
    function stop() {
      ticket++
      stopStream(stream)
      view.srcObject = null
      set(false)
    }
    async function start() {
      stop()
      if (document.hidden || closed) return
      const run = ticket
      fail('')
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: front ? 'user' : 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        })
        if (run !== ticket || closed) {
          stopStream(s)
          return
        }
        stream = s
        view.srcObject = s
        await view.play()
        if (run === ticket) set(true)
      } catch {
        if (run === ticket) {
          stop()
          fail('Camera unavailable. Allow access in your browser or upload a photo.')
        }
      }
    }
    void start()
    document.addEventListener('visibilitychange', start)
    window.addEventListener('pagehide', stop)
    return () => {
      closed = true
      stop()
      document.removeEventListener('visibilitychange', start)
      window.removeEventListener('pagehide', stop)
    }
  }, [front, nonce])
  return (
    <>
      <video ref={video} autoPlay playsInline muted aria-label="Live camera" />
      {problem ? (
        <div className="cameraError">
          <Camera size={38} />
          {problem}
          <Button onClick={() => retry(nonce + 1)}>Try camera again</Button>
        </div>
      ) : (
        <>
          <div aria-hidden className="corners">
            <i />
            <i />
            <i />
            <i />
          </div>
          <span className="cameraHint">{ready ? 'Center your subject' : 'Starting camera…'}</span>
          <button
            className="shutter"
            disabled={!ready}
            aria-label="Capture"
            onClick={() => onCapture(video.current!)}
          />
          <button aria-label="Switch camera" className="flip" onClick={() => flip(!front)}>
            <SwitchCamera />
          </button>
        </>
      )}
    </>
  )
}
function Preview({
  url,
  cropping,
  area,
  select,
}: {
  url: string
  cropping: boolean
  area?: Area
  select: (a: Area) => void
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect(),
      clamp = (v: number) => Math.max(0, Math.min(1, v))
    return {
      x: clamp((e.clientX - box.left) / box.width),
      y: clamp((e.clientY - box.top) / box.height),
    }
  }
  return (
    <div
      className={'preview ' + (cropping ? 'crop' : '')}
      onPointerDown={(e) => {
        if (cropping) {
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = point(e)
        }
      }}
      onPointerMove={(e) => {
        if (!cropping || !start.current) return
        const { x, y } = point(e),
          p = start.current
        select({ x: Math.min(p.x, x), y: Math.min(p.y, y), w: Math.abs(x - p.x), h: Math.abs(y - p.y) })
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
    >
      <Image src={url} alt="Photo preview" width={1600} height={1600} draggable={false} unoptimized />
      {area && (
        <div
          style={{
            left: area.x * 100 + '%',
            top: area.y * 100 + '%',
            width: area.w * 100 + '%',
            height: area.h * 100 + '%',
          }}
        />
      )}
    </div>
  )
}
export default function Scan() {
  const upload = useSearchParams().has('upload'),
    router = useRouter(),
    input = useRef<HTMLInputElement>(null)
  const { missing, settings, signed, ready } = useGuide()
  const { automatic, voice } = settings.voicePreferences
  const neural = narrator(voice, settings.language)
  const [camera, open] = useState(!upload),
    [blob, set] = useState<Blob>(),
    [url, show] = useState(''),
    [problem, fail] = useState(''),
    [busy, wait] = useState(''),
    [crop, toggle] = useState(false),
    [area, select] = useState<Area>(),
    [objects, choose] = useState<string[]>([]),
    [geo, mark] = useState<Awaited<ReturnType<typeof locate>>>(),
    [wiki, lookup] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url)
  }, [url])
  function reset() {
    fail('')
    choose([])
    toggle(false)
    select(undefined)
    mark(undefined)
    lookup(false)
  }
  async function prepare(input: Blob | HTMLVideoElement) {
    reset()
    wait('Preparing photo')
    try {
      const photo = await compress(input)
      set(photo)
      show(URL.createObjectURL(photo))
      open(false)
    } catch (e) {
      fail(message(e))
    } finally {
      wait('')
    }
  }
  function takeSelection(field: HTMLInputElement) {
    const file = field.files?.[0]
    if (!file) return
    field.value = ''
    void prepare(file)
  }
  async function run(focus?: string) {
    if (!blob || busy || active.current) return
    if (!navigator.onLine) {
      fail('New scans require internet access.')
      return
    }
    const ac = new AbortController()
    active.current = ac
    // Request audio while Identify (or a subject choice) is still a user gesture.
    let output = automatic && neural ? openOutput() : undefined
    wait('Identifying your subject')
    fail('')
    try {
      if (missing.length) {
        const health = await api<{ ok: boolean }>('health', 'GET', undefined, ac.signal)
        if (!health.ok) throw Error('Finish setup in Profile to enable identification.')
      }
      if (ready && automatic && neural) prepareNarrator(neural.model)
      const form = new FormData()
      form.set('image', area ? await compress(blob, area) : blob, 'scan.jpg')
      if (geo) form.set('location', JSON.stringify(geo))
      if (focus) form.set('focus', focus)
      if (wiki) form.set('reference', 'yes')
      const r = await api<{ id?: string; objects?: string[] }>('analyze', 'POST', form, ac.signal)
      if (ac.signal.aborted) return
      if (r.id) {
        if (automatic) {
          queueNarration(r.id, output)
          output = undefined
        }
        router.replace('/discovery/' + r.id)
        return
      }
      choose(r.objects || [])
    } catch (e) {
      fail(message(e))
    } finally {
      closeOutput(output)
    }
    active.current = null
    wait('')
  }
  function retake() {
    reset()
    set(undefined)
    show('')
    open(true)
  }
  async function position() {
    if (geo) {
      mark(undefined)
      return
    }
    wait('Finding location')
    fail('')
    try {
      mark(await locate())
    } catch (e) {
      fail(message(e))
    } finally {
      wait('')
    }
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="scanner stack">
        <div className="sectionTitle">
          <h1 className="page-title">
            <Sticker subject="Technology" />
            Scan
          </h1>
          <span className="muted">{blob ? 'Review photo' : 'Camera & gallery'}</span>
        </div>
        <div className="finder">
          {url ? (
            <Preview
              url={url}
              area={area}
              cropping={crop && !busy && !objects.length}
              select={select}
            />
          ) : camera ? (
            <CameraView onCapture={prepare} />
          ) : (
            <div className="cameraError">
              <ImagePlus size={44} />
              <h2>Choose a photo</h2>
              <span>JPEG, PNG or WebP · up to 24 MB</span>
              <Button onClick={() => input.current?.click()}>Browse photos</Button>
            </div>
          )}
          {busy && (
            <div className="analyzing">
              <motion.span
                className="scan-line"
                aria-hidden
                animate={{ top: ['6%', '94%', '6%'] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              />
              <Loading variant="scan" label={busy} />
            </div>
          )}
        </div>
        {problem && <Failure error={problem} />}
        <input
          hidden
          type="file"
          aria-label="Photo file"
          accept="image/jpeg,image/png,image/webp"
          ref={(field) => {
            input.current = field
            // A file can already be selected when React hydrates the server-rendered input.
            if (field) takeSelection(field)
          }}
          onChange={(e) => takeSelection(e.currentTarget)}
        />
        {objects.length > 0 && (
          <div className="stack">
            <h2>Which subject?</h2>
            {objects.map((o, i) => (
              <Button key={i} disabled={!!busy} onClick={() => run(o)}>
                {o}
              </Button>
            ))}
          </div>
        )}
        <div className="actions wrapline justify-center">
          {blob ? (
            <>
              <Button variant="outline" disabled={!!busy} onClick={retake}>
                <RotateCcw />
                Retake
              </Button>
              {!objects.length && (
                <Button
                  variant="outline"
                  aria-pressed={crop}
                  disabled={!!busy}
                  onClick={() => {
                    toggle(!crop)
                    select(undefined)
                  }}
                >
                  <Crop />
                  {crop ? 'Clear crop' : 'Crop'}
                </Button>
              )}
            </>
          ) : (
            !camera && (
              <Button onClick={retake} variant="outline">
                <Camera />
                Use camera
              </Button>
            )
          )}
          {(camera || blob) && (
            <Button variant="outline" disabled={!!busy} onClick={() => input.current?.click()}>
              <ImagePlus />
              {blob ? 'Replace' : 'Upload photo'}
            </Button>
          )}
        </div>
        {crop && !objects.length && <p>Drag over the photo to select one object.</p>}
        {blob && (
          <>
            <div className="scanOptions">
              <button className="more" disabled={!!busy} onClick={position}>
                <MapPin />
                {geo ? 'Remove location' : 'Add approximate location'}
              </button>
              <label>
                <input
                  type="checkbox"
                  disabled={!!busy}
                  checked={wiki}
                  onChange={(e) => lookup(e.target.checked)}
                />{' '}
                Look up subject title on Wikipedia
              </label>
            </div>
            {!objects.length && (
              <Button size="lg" disabled={!!busy || (crop && !area)} onClick={() => run()}>
                <ScanLine />
                Identify & save
              </Button>
            )}
            {signed && ready && (
              <p>
                {automatic
                  ? 'Your discovery will be read aloud automatically.' +
                    (neural ? ' Piper downloads about 92 MB on first use.' : '')
                  : 'Automatic narration is off. Turn it on in Profile.'}
              </p>
            )}
            {missing.length > 0 && (
              <p>Local preview only. Identification needs {missing.join(', ')}.</p>
            )}
          </>
        )}
        <p className="muted">
          Only the photo you submit goes to OpenAI. Successful scans are saved privately. A photo can’t
          confirm edibility, toxicity, exact composition, temperature or medical safety.
        </p>
      </div>
    </MotionConfig>
  )
}
