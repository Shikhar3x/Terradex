'use client'
import Link from 'next/link'
import { useState } from 'react'
import {
  Sun,
  ScanLine,
  ImagePlus,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Heart,
  Layers3,
  Camera,
} from 'lucide-react'
import { useGuide } from '@/components/shell'
import { Button } from '@/components/ui/button'
import { useData } from '@/lib/client'
import { CategoryLabel, Cards, Empty, Failure, Loading } from '@/components/common'
import { categories, type Listing, type Stats } from '@/lib/schema'
import { categoryLabels, fieldStyle } from '@/lib/labels'
import { Sticker } from '@/components/stickers'
export default function Explore() {
  const { name, signed } = useGuide()
  const [all, setAll] = useState(false)
  const recent = useData<Listing>(signed ? 'discoveries?limit=4' : null)
  const { data } = useData<Stats>(signed ? 'stats' : null)
  return (
    <>
      <section className="hero">
        <div className="mascot" aria-hidden />
        <div className="greeting">
          <Sun fill="#ffdb47" size={21} /> Hello, {name || 'explorer'}!
        </div>
        <h1>
          What will you
          <br />
          <span>discover</span> today?
        </h1>
        <div className="actions">
          <Button size="lg" asChild>
            <Link href="/scan">
              <Camera />
              Scan an object
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/scan?upload=1">
              <ImagePlus />
              Upload photo
            </Link>
          </Button>
        </div>
      </section>
      {data && (
        <div className="stats">
          <Link href="/collection">
            <BookOpen />
            <b>{data.total}</b> Discoveries
          </Link>
          <Link href="/collection?favorite=1">
            <Heart />
            <b>{data.favorites}</b> Favorites
          </Link>
          <Link href="/collection">
            <Layers3 />
            <b>{data.categories}</b> Categories
          </Link>
        </div>
      )}
      <section>
        <div className="sectionTitle">
          <h2>
            <Layers3 className="title-icon" />
            Browse by category
          </h2>
          <button className="more" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? 'Show less' : 'View all'}
            {all ? <ChevronUp /> : <ChevronDown />}
          </button>
        </div>
        <div className="subjects">
          {categories.slice(0, all ? undefined : 8).map((c) => (
            <Link href={'/collection?category=' + c} key={c} style={fieldStyle(categoryLabels[c])}>
              <Sticker subject={c} />
              <CategoryLabel category={c} />
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="sectionTitle">
          <h2>
            <ScanLine className="title-icon" />
            Recent discoveries
          </h2>
          <Link className="more" href="/collection">
            View collection <ArrowRight />
          </Link>
        </div>
        {!signed ? (
          <Empty />
        ) : recent.error ? (
          <Failure error={recent.error} retry={recent.reload} />
        ) : !recent.data ? (
          <Loading variant="cards" label="Loading recent discoveries" />
        ) : recent.data.items.length ? (
          <Cards items={recent.data.items} />
        ) : (
          <Empty />
        )}
      </section>
    </>
  )
}
