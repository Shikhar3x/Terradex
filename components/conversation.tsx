'use client'
import { useState } from 'react'
import { Send } from 'lucide-react'
import type { Discovery, Message } from '@/lib/schema'
import { api, message } from '@/lib/client'
import { Player, Recorder } from './voice'
import { Button } from './ui/button'
import { Failure } from './common'
import { useGuide } from './shell'
export default function Conversation({ d, initial }: { d: Discovery; initial: Message[] }) {
  const { settings } = useGuide()
  const [history, set] = useState(initial),
    [draft, edit] = useState(''),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [voice, listen] = useState(false)
  async function send() {
    if (!draft.trim() || busy || voice) return
    wait(true)
    fail('')
    try {
      const r = await api<Message[]>('chat', 'POST', { id: d.id, question: draft })
      set([...history, ...r].slice(-100))
      edit('')
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <section className="stack chat">
      <h2>Ask about {d.name}</h2>
      <p>
        {settings.explanationMode} · {settings.language} · Questions, recent context and submitted voice
        recordings go to OpenAI. Review the transcript before sending.
      </p>
      {history.map((m, i) => (
        <div key={i + m.text.slice(0, 20)} className={m.role}>
          <strong>{m.role === 'user' ? 'You' : 'TerraDex'}</strong>
          <p>{m.text}</p>
          {m.role === 'assistant' && <Player text={m.text} language={m.language} />}
        </div>
      ))}
      <div className="actions wrapline">
        {d.analysis.questions.map((q) => (
          <button key={q} className="suggest" onClick={() => edit(q)}>
            {q}
          </button>
        ))}
      </div>
      <textarea
        aria-label="Question"
        placeholder="Type a question or record up to 30 seconds"
        value={draft}
        maxLength={1400}
        onChange={(e) => edit(e.target.value)}
        disabled={busy}
      />
      <div className="actions justify-end">
        {voice && <small role="status">Voice input active</small>}
        <Recorder disabled={busy} onBusy={listen} transcript={edit} />
        <Button disabled={voice || busy || !draft.trim() || draft.length > 1400} onClick={send}>
          <Send />
          {busy ? 'Asking…' : 'Send'}
        </Button>
      </div>
      {error && <Failure error={error} />}
    </section>
  )
}
