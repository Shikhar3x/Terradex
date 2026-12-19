'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { useEffect, createContext, useContext, useState } from 'react'
import { Compass, BookOpen, Columns2, ScanLine, UserRound, WifiOff } from 'lucide-react'
import { Brand } from './brand'
import { Button } from './ui/button'
import { defaults, type Settings } from '@/lib/schema'
import { useData } from '@/lib/client'
import { clearNarrationUnless } from '@/lib/scan-narration'
const Context = createContext({
  signed: false,
  missing: [] as string[],
  name: '',
  settings: defaults,
  refresh: () => {},
  updateSettings: (() => {}) as (settings: Settings) => void,
  ready: false,
  problem: '',
})
export const useGuide = () => useContext(Context)
function Identity({ onName }: { onName: (s: string) => void }) {
  const { user } = useUser()
  useEffect(() => {
    onName(user?.firstName || '')
  }, [user, onName])
  return null
}
const tabs = [
  ['/', 'Explore', Compass],
  ['/collection', 'Collection', BookOpen],
  ['/compare', 'Compare', Columns2],
  ['/scan', 'Scan', ScanLine],
  ['/profile', 'Profile', UserRound],
] as const
export function Shell({
  children,
  signed,
  missing,
}: {
  children: React.ReactNode
  signed: boolean
  missing: string[]
}) {
  const path = usePathname(),
    [name, setName] = useState(''),
    [offline, setOffline] = useState(false)
  const { data, error, reload, replace } = useData<Settings>(signed ? 'settings' : null)
  const settings = data || defaults
  useEffect(() => {
    clearNarrationUnless(path)
  }, [path])
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])
  useEffect(() => {
    function online() {
      setOffline(!navigator.onLine)
    }
    online()
    window.addEventListener('online', online)
    window.addEventListener('offline', online)
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', online)
    }
  }, [])
  const link = ([href, title, Icon]: (typeof tabs)[number]) => (
    <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
      <Icon size={19} />
      {title}
    </Link>
  )
  return (
    <Context.Provider
      value={{
        signed,
        missing,
        name,
        settings,
        refresh: reload,
        updateSettings: replace,
        ready: !!data || !signed,
        problem: error || '',
      }}
    >
      {signed && <Identity onName={setName} />}
      <header>
        <div className="wrap top">
          <Brand />
          <nav aria-label="Main">{tabs.slice(0, 3).map(link)}</nav>
          <div className="actions">
            <Button asChild className="topScan">
              <Link href="/scan">
                <ScanLine />
                Scan
              </Link>
            </Button>
            <Link href="/profile" aria-label="Profile" className="avatar">
              {name ? name[0].toUpperCase() : <UserRound size={20} />}
            </Link>
          </div>
        </div>
      </header>
      {offline && (
        <div role="status" className="offline">
          <WifiOff /> Offline · New scans require internet
        </div>
      )}
      <main className="wrap">{children}</main>
      <nav className="bottom" aria-label="Mobile">
        {tabs.filter((t) => t[0] !== '/compare').map(link)}
      </nav>
    </Context.Provider>
  )
}
