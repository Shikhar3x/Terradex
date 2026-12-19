import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { configured, allowed, missing } from '@/lib/access'
import { Login } from '@/components/auth'
import { Shell } from '@/components/shell'
export const dynamic = 'force-dynamic'
export default async function Guide({ children }: { children: React.ReactNode }) {
  if (configured()) {
    const { userId } = await auth()
    if (!userId) redirect('/sign-in')
    if (!allowed(userId)) return <Login deniedUserId={userId} />
  }
  return (
    <Shell signed={configured()} missing={missing()}>
      {children}
    </Shell>
  )
}
