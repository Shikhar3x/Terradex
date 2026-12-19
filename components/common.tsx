'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Heart, ArrowRight, LoaderCircle } from 'lucide-react'
import { Button } from './ui/button'
import type { Entry } from '@/lib/schema'
import { categoryLabels, typeLabels, fieldStyle } from '@/lib/labels'
import { api, message } from '@/lib/client'
import { useGuide } from './shell'
export function Loading() {
  return (
    <div className="loading" aria-label="Loading" role="status">
      <LoaderCircle className="animate-spin" />
    </div>
  )
}
export function Failure({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="failure" role="alert">
      {error}{' '}
      {retry && (
        <Button variant="outline" size="sm" onClick={retry}>
          Retry
        </Button>
      )}
    </div>
  )
}
export function Empty({ filtered = false }: { filtered?: boolean }) {
  const { signed } = useGuide()
  return (
    <div className="empty">
      <span>
        <BookOpen size={34} />
      </span>
      <div>
        <h3>
          {filtered
            ? 'No matches yet'
            : signed
              ? 'Start your field guide'
              : 'Your field guide starts here'}
        </h3>
        <p>
          {filtered
            ? 'Try another filter or add a discovery.'
            : signed
              ? 'Scan something nearby to save your first discovery.'
              : 'Finish private account setup to identify and save discoveries.'}
        </p>
      </div>
      <Link className="more" href={signed ? '/scan' : '/profile'}>
        {signed ? 'Open scanner' : 'Set up TerraDex'} <ArrowRight />
      </Link>
    </div>
  )
}
export function CategoryLabel({ category }: { category: Entry['category'] }) {
  return (
    <span className="category-label field" style={fieldStyle(categoryLabels[category])}>
      <span aria-hidden>{categoryLabels[category].emoji}</span>
      {category}
    </span>
  )
}
export function Badges({ types }: { types: Entry['types'] }) {
  return (
    <div className="actions wrapline">
      {types.map((t) => {
        const { emoji, meaning } = typeLabels[t]
        return (
          <Link
            href={'/collection?type=' + t}
            key={t}
            title={meaning}
            className="badge field"
            style={fieldStyle(typeLabels[t])}
          >
            <span aria-hidden>{emoji}</span>
            {t}
          </Link>
        )
      })}
    </div>
  )
}
export function Photo({ entry, priority = false }: { entry: Entry; priority?: boolean }) {
  return (
    <Image
      alt={entry.name}
      src={'/api/images/' + entry.imageId}
      unoptimized
      fill
      priority={priority}
      className="object-cover"
    />
  )
}
export function Favorite({ entry }: { entry: Entry }) {
  const [fav, set] = useState(entry.isFavorite),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  async function toggle() {
    wait(true)
    fail('')
    try {
      await api('discoveries/' + entry.id, 'PATCH', { isFavorite: !fav })
      set(!fav)
    } catch (e) {
      fail(message(e))
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <Button
        size="icon"
        variant="outline"
        aria-pressed={fav}
        aria-label={fav ? 'Unfavorite' : 'Favorite'}
        onClick={toggle}
        disabled={busy}
      >
        <Heart fill={fav ? '#d73254' : 'none'} color={fav ? '#d73254' : 'currentColor'} />
      </Button>
      {error && <Failure error={error} />}
    </>
  )
}
export function Cards({ items, list = false }: { items: Entry[]; list?: boolean }) {
  return (
    <div className={list ? 'entries rows' : 'entries'}>
      {items.map((item) => (
        <article key={item.id}>
          <Link href={'/discovery/' + item.id}>
            <div className="thumb">
              <Photo entry={item} />
            </div>
            <div className="caption">
              <small>
                <CategoryLabel category={item.category} />
              </small>
              <h3>{item.name}</h3>
              {item.scientificName && <em>{item.scientificName}</em>}
            </div>
          </Link>
          <Favorite entry={item} />
        </article>
      ))}
    </div>
  )
}
