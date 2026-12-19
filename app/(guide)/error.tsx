'use client'
import { Failure } from '@/components/common'
export default function ErrorPage({ retry }: { retry: () => void }) {
  return <Failure error="Couldn’t open this page." retry={retry} />
}
