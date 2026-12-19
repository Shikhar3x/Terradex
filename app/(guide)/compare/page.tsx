'use client'
import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { api, message, useData } from '@/lib/client'
import type { Listing, Comparison, Entry } from '@/lib/schema'
import { CategoryLabel, Empty, Failure, Loading, Photo } from '@/components/common'
import { Button } from '@/components/ui/button'
import { useGuide } from '@/components/shell'
import { Sticker } from '@/components/stickers'
function Pick({
  side,
  id,
  other,
  choose,
}: {
  side: string
  id: string
  other: string
  choose: (id: string) => void
}) {
  const [q, search] = useState(''),
    [cursor, more] = useState('')
  const { data, error, reload } = useData<Listing>(
    'discoveries?limit=12&q=' + encodeURIComponent(q) + (cursor ? '&cursor=' + cursor : ''),
  )
  const selected = useData<{ discovery: Entry }>(id ? 'discoveries/' + encodeURIComponent(id) : null)
  const d = selected.data?.discovery
  return (
    <div className="stack">
      {id ? (
        <>
          {d ? (
            <>
              <div className="thumb">
                <Photo entry={d} />
              </div>
              <h3>{d.name}</h3>
              <p>
                <CategoryLabel category={d.category} /> · {d.identificationCertainty} certainty
              </p>
            </>
          ) : selected.error ? (
            <Failure error={selected.error} />
          ) : (
            <Loading variant="rows" label={`Loading ${side.toLowerCase()} discovery`} />
          )}
          <Button variant="outline" onClick={() => choose('')}>
            Change
          </Button>
        </>
      ) : (
        <>
          <input
            aria-label={side + ' discovery'}
            placeholder="Find a discovery"
            maxLength={90}
            value={q}
            onChange={(e) => {
              search(e.target.value)
              more('')
            }}
          />
          {error ? (
            <Failure error={error} retry={reload} />
          ) : !data ? (
            <Loading variant="rows" label={`Loading ${side.toLowerCase()} choices`} />
          ) : (
            <>
              {!data.items.length && <p>No discoveries found</p>}
              {data.items.map((e) => (
                <button
                  className="pick"
                  key={e.id}
                  disabled={other === e.id}
                  onClick={() => choose(e.id)}
                >
                  <span className="thumb">
                    <Photo entry={e} />
                  </span>
                  {e.name}
                </button>
              ))}
              {data.next && (
                <button className="more" onClick={() => more(data.next!)}>
                  Next page
                </button>
              )}
              {cursor && (
                <button className="more" onClick={() => more('')}>
                  First page
                </button>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
export default function Compare() {
  const params = useSearchParams(),
    { signed } = useGuide()
  const [left, a] = useState(params.get('left') || ''),
    [right, b] = useState(''),
    [result, set] = useState<Comparison>(),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  async function run() {
    wait(true)
    fail('')
    try {
      set(await api<Comparison>('compare', 'POST', { left, right }))
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <div className="reading stack">
      <h1 className="page-title">
        <Sticker subject="Minerals" />
        Compare discoveries
      </h1>
      <p>Pick two subjects. Comparing sends their saved analyses to OpenAI.</p>
      {!signed ? (
        <Empty />
      ) : (
        <>
          <fieldset disabled={busy} className="pair">
            <Pick
              side="Left"
              id={left}
              other={right}
              choose={(v) => {
                a(v)
                set(undefined)
              }}
            />
            <Pick
              side="Right"
              id={right}
              other={left}
              choose={(v) => {
                b(v)
                set(undefined)
              }}
            />
          </fieldset>
          {error && <Failure error={error} />}
          {busy && <Loading variant="compact" label="Comparing discoveries" />}
          {result ? (
            <>
              <h2>Key differences</h2>
              <p>{result.summary}</p>
              {result.rows.map((r) => (
                <div className="comparison" key={r.property}>
                  <h3>{r.property}</h3>
                  <div className="pair">
                    <p>{r.left}</p>
                    <p>{r.right}</p>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <Button disabled={!left || !right || busy} onClick={run}>
              {busy ? 'Comparing…' : 'Compare'}
            </Button>
          )}
        </>
      )}
    </div>
  )
}
