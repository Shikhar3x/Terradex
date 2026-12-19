'use client'
import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  ChevronLeft,
  Share2,
  Trash2,
  Columns2,
  ExternalLink,
  Pencil,
  CheckCircle2,
  LoaderCircle,
  NotebookPen,
} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import type { Discovery, Message } from '@/lib/schema'
import { api, message, useData } from '@/lib/client'
import { Button } from '@/components/ui/button'
import { Player } from '@/components/voice'
import { Sticker } from '@/components/stickers'
import { DiscoveryMap } from '@/components/discovery-map'
import { CategoryLabel, Photo, Badges, Failure, Favorite, Loading } from '@/components/common'
const Conversation = dynamic(() => import('@/components/conversation'))
type Detail = { discovery: Discovery; messages: Message[] }
export default function Page() {
  const { id } = useParams<{ id: string }>()
  const { data, error, reload } = useData<Detail>('discoveries/' + encodeURIComponent(id))
  return error ? (
    <Failure error={error} retry={reload} />
  ) : data ? (
    <Profile key={id} {...data} />
  ) : (
    <Loading label="Loading your discovery" />
  )
}
function Profile({ discovery: d, messages }: Detail) {
  const a = d.analysis
  const [status, report] = useState('')
  async function share() {
    report('')
    const text = d.name + ' · ' + a.description + ' — TerraDex'
    try {
      if (navigator.share) await navigator.share({ title: d.name, text })
      else {
        await navigator.clipboard.writeText(text)
        report('Summary copied')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        report('Sharing is unavailable. Select the overview to copy it.')
    }
  }
  return (
    <div className="stack">
      <div className="sectionTitle">
        <Link className="more" href="/collection">
          <ChevronLeft />
          Collection
        </Link>
        <div className="actions">
          <Favorite entry={d} />
          <Button size="icon" variant="outline" aria-label="Share summary" onClick={share}>
            <Share2 />
          </Button>
          <Button variant="outline" asChild>
            <Link href={'/compare?left=' + d.id}>
              <Columns2 />
              Compare
            </Link>
          </Button>
        </div>
      </div>
      {status && <div role="status">{status}</div>}
      <div className="detail">
        <div>
          <div className="portrait">
            <Photo entry={d} priority />
          </div>
          <p className="meta">
            {new Date(d.createdAt).toLocaleDateString()}
            {d.optionalLocation &&
              ' · ' + d.optionalLocation.latitude + ', ' + d.optionalLocation.longitude}
          </p>
        </div>
        <div className="stack">
          <div>
            <small>
              <CategoryLabel category={d.category} />
              {d.subcategory && ' / ' + d.subcategory}
            </small>
            <h1 className="page-title">
              <Sticker subject={d.category} />
              {d.name}
            </h1>
            {d.scientificName && <em>{d.scientificName}</em>}
          </div>
          <Badges types={d.types} />
          <strong className="certainty">Identification certainty · {d.identificationCertainty}</strong>
          {a.alternatives.length > 0 && <p>Other possibilities include {a.alternatives.join(', ')}.</p>}
          <p className="lead">{a.description}</p>
          <Player text={d.narration} id={d.id} language={d.language} />
          <details>
            <summary>Narration text</summary>
            <p>{d.narration}</p>
          </details>
        </div>
      </div>
      <div className="reading">
        <DiscoveryMap analysis={a} language={d.language} />
        <section className="stack">
          <h2>Overview</h2>
          <p>{a.explanation}</p>
          {a.interestingFacts.length > 0 && (
            <>
              <h2>Did you know?</h2>
              <ul>
                {a.interestingFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </>
          )}
          <aside>
            {a.hazards && <p>{a.hazards}</p>}AI identification can be wrong. Verify with an expert. A
            photograph can’t establish safety, edibility, toxicity, exact composition or temperature.
          </aside>
          {d.sources.length > 0 && (
            <>
              <h3>Further reading</h3>
              {d.sources.map((s) => (
                <a className="more" key={s.url} href={s.url} target="_blank" rel="noreferrer">
                  Wikipedia · {s.title}
                  <ExternalLink />
                </a>
              ))}
            </>
          )}
          {a.related.length > 0 && (
            <>
              <h3>Related subjects in your collection</h3>
              <div className="actions wrapline">
                {a.related.map((n) => (
                  <Link className="suggest" key={n} href={'/collection?q=' + encodeURIComponent(n)}>
                    {n}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
        <Conversation d={d} initial={messages} />
        <PersonalNotes discovery={d} />
      </div>
    </div>
  )
}

function PersonalNotes({ discovery }: { discovery: Discovery }) {
  const path = 'discoveries/' + discovery.id
  const [saved, setSaved] = useState(discovery.notes ?? '')
  const [draft, setDraft] = useState(saved)
  const [editing, setEditing] = useState(!saved)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [cleared, setCleared] = useState(false)
  const notes = draft.trim() ? draft : ''
  const changed = notes !== saved

  async function saveNotes() {
    if (saving || !changed) return
    setSaving(true)
    setError('')
    try {
      const result = await api<{ notes: string }>(path, 'PATCH', { notes })
      if (result.notes !== notes) throw Error('The server did not confirm your changes. Try again.')
      setSaved(result.notes)
      setDraft(result.notes)
      setEditing(!result.notes)
      setCleared(!result.notes)
    } catch (e) {
      setError(message(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <section id="notes" className="stack">
        <h2 className="actions">
          <NotebookPen className="title-icon" />
          Personal notes
        </h2>
        {editing ? (
          <textarea
            aria-label="Personal notes"
            placeholder="Write what you noticed…"
            value={draft}
            autoFocus={!!saved}
            maxLength={5000}
            readOnly={saving}
            onChange={(e) => {
              setDraft(e.target.value)
              setError('')
              setCleared(false)
            }}
          />
        ) : (
          <p className="savedNote">{saved}</p>
        )}
        {error && <Failure error={'Couldn’t confirm the save. ' + error} />}
        <div className="actions wrapline justify-between">
          <div className="actions wrapline">
            {editing ? (
              <>
                <Button disabled={saving || !changed} onClick={saveNotes}>
                  {saving ? (
                    <>
                      <LoaderCircle className="animate-spin" /> Saving…
                    </>
                  ) : !notes && saved ? (
                    'Clear notes'
                  ) : (
                    'Save notes'
                  )}
                </Button>
                {saved && (
                  <Button
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      setDraft(saved)
                      setEditing(false)
                      setError('')
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </>
            ) : (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Edit notes
              </Button>
            )}
          </div>
          <div role="status" className="noteState">
            {!editing || cleared ? (
              <span>
                <CheckCircle2 size={18} />
                {cleared ? 'Notes cleared' : 'Notes saved'}
              </span>
            ) : changed && !saving ? (
              'Unsaved changes'
            ) : null}
          </div>
        </div>
      </section>
      <DeleteDiscovery discovery={discovery} disabled={saving} />
    </>
  )
}

function DeleteDiscovery({ discovery, disabled }: { discovery: Discovery; disabled: boolean }) {
  const router = useRouter()
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  async function remove() {
    wait(true)
    fail('')
    try {
      await api('discoveries/' + discovery.id, 'DELETE')
      router.replace('/collection')
    } catch (e) {
      fail(message(e))
      wait(false)
    }
  }
  return (
    <div className="actions justify-end mt-5">
      <Dialog.Root onOpenChange={() => fail('')}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" disabled={disabled}>
            <Trash2 /> Delete discovery
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog panel stack">
            <Dialog.Title>Delete {discovery.name}?</Dialog.Title>
            <Dialog.Description>
              This permanently deletes the discovery, photo, notes and conversation.
            </Dialog.Description>
            {error && <Failure error={error} />}
            <div className="actions">
              <Dialog.Close asChild>
                <Button disabled={busy} variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button disabled={busy} variant="destructive" onClick={remove}>
                Delete permanently
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
