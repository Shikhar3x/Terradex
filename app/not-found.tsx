import Link from 'next/link'
import { Brand } from '@/components/brand'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="login">
      <div className="login-frame">
        <section className="welcome">
          <Brand />
          <h1>
            Off the <span>map!</span>
          </h1>
          <div className="mascot" aria-hidden />
        </section>
        <div className="login-form">
          <div className="stack">
            <h2>Page not found</h2>
            <p>Try a different link or return to your guide.</p>
            <Button asChild>
              <Link href="/">Back to Explore</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
