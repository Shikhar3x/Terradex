'use client'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Heart, Columns2, LayoutGrid, List, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Cards, Empty, Failure, Loading } from '@/components/common'
import { categoryLabels, typeLabels, fieldStyle } from '@/lib/labels'
import { categories, elements, type Listing, type Entry } from '@/lib/schema'
import { api, message, useData } from '@/lib/client'
import { useGuide } from '@/components/shell'
import { Sticker } from '@/components/stickers'
function Results({ query }: { query: string }) {
  const { signed } = useGuide()
  const { data, error, reload } = useData<Listing>('discoveries?' + query)
  const [rows, setRows] = useState<Entry[]>([]),
    [next, setNext] = useState<string | null>(),
    [issue, fail] = useState(''),
    [busy, wait] = useState(false)
  const [list, setList] = useState(false)
  const cursor = next === undefined ? data?.next : next
  async function more() {
    wait(true)
    fail('')
    try {
      const r = await api<Listing>('discoveries?' + query + '&cursor=' + cursor)
      setRows([...rows, ...r.items])
      setNext(r.next)
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  if (!signed && error) return <Empty />
  if (error) return <Failure error={error} retry={reload} />
  if (!data) return <Loading variant="cards" label="Loading your collection" />
  if (!data.items.length) return <Empty filtered={!!query} />
  return (
    <div className="stack">
      <div className="actions justify-end">
        <Button
          size="icon"
          aria-label="Grid"
          aria-pressed={!list}
          variant={list ? 'outline' : 'default'}
          onClick={() => setList(false)}
        >
          <LayoutGrid />
        </Button>
        <Button
          size="icon"
          aria-label="List"
          variant={list ? 'default' : 'outline'}
          aria-pressed={list}
          onClick={() => setList(true)}
        >
          <List />
        </Button>
      </div>
      <Cards items={data.items.concat(rows)} list={list} />
      {issue && <Failure error={issue} />}
      {cursor && (
        <Button disabled={busy} onClick={more}>
          Load more
        </Button>
      )}
    </div>
  )
}
export default function Collection() {
  const params = useSearchParams()
  return <Browser key={params.toString()} initial={Object.fromEntries(params)} />
}
function Browser({ initial }: { initial: Record<string, string> }) {
  const [q, set] = useState(initial.q || ''),
    [term, search] = useState(q),
    [category, cat] = useState(initial.category || ''),
    [type, tag] = useState(initial.type || ''),
    [fav, favorite] = useState(initial.favorite === '1')
  useEffect(() => {
    const t = setTimeout(() => search(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])
  const selectedCategory = categories.find((c) => c === category)
  const selectedType = elements.find((t) => t === type)
  const query = new URLSearchParams({
    ...(term && { q: term }),
    ...(category && { category }),
    ...(type && { type }),
    ...(fav && { favorite: '1' }),
  }).toString()
  return (
    <div className="stack">
      <div className="sectionTitle">
        <h1 className="page-title">
          <Sticker subject="Plants" />
          Collection
        </h1>
        <Button variant="outline" asChild>
          <Link href="/compare">
            <Columns2 />
            Compare
          </Link>
        </Button>
      </div>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            aria-label="Search"
            placeholder="Search your discoveries"
            maxLength={90}
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <select
          className={selectedCategory && 'field'}
          style={selectedCategory && fieldStyle(categoryLabels[selectedCategory])}
          aria-label="Category"
          value={category}
          onChange={(e) => cat(e.target.value)}
        >
          <option className="neutral" value="">
            All categories
          </option>
          {categories.map((c) => (
            <option key={c} className="field" style={fieldStyle(categoryLabels[c])} value={c}>
              {categoryLabels[c].emoji} {c}
            </option>
          ))}
        </select>
        <select
          className={selectedType && 'field'}
          style={selectedType && fieldStyle(typeLabels[selectedType])}
          aria-label="Type"
          value={type}
          onChange={(e) => tag(e.target.value)}
        >
          <option className="neutral" value="">
            All types
          </option>
          {elements.map((c) => (
            <option key={c} className="field" style={fieldStyle(typeLabels[c])} value={c}>
              {typeLabels[c].emoji} {c}
            </option>
          ))}
        </select>
        <Button variant={fav ? 'default' : 'outline'} aria-pressed={fav} onClick={() => favorite(!fav)}>
          <Heart />
          Favorites
        </Button>
      </div>
      {query && (
        <button
          className="more self-start"
          onClick={() => {
            set('')
            search('')
            cat('')
            tag('')
            favorite(false)
          }}
        >
          Clear filters
        </button>
      )}
      <Results key={query} query={query} />
    </div>
  )
}
