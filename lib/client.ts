'use client'
import { useEffect, useState } from 'react'
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Please try again.')
export async function api<T>(
  path: string,
  method = 'GET',
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const form = body instanceof FormData
  const timer = AbortSignal.timeout(115000)
  let res: Response
  try {
    res = await fetch('/api/' + path, {
      method,
      signal: signal ? AbortSignal.any([signal, timer]) : timer,
      cache: 'no-store',
      headers: {
        ...(!form && body ? { 'Content-Type': 'application/json' } : {}),
        ...(method === 'POST' ? { 'Idempotency-Key': crypto.randomUUID() } : {}),
      },
      body: form ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Error(
      timer.aborted
        ? 'Request timed out. Check your collection before retrying.'
        : 'Connection lost. Check your internet connection.',
    )
  }
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw Error(data?.error || 'Service unavailable. Try again later.')
  return data
}
export function useData<T>(path: string | null) {
  const [state, set] = useState<{ key: string; data?: T; error?: string }>()
  const [nonce, retry] = useState(0)
  const key = path + '#' + nonce
  useEffect(() => {
    if (!path) return
    const ac = new AbortController()
    api<T>(path, 'GET', undefined, ac.signal)
      .then((data) => {
        if (!ac.signal.aborted) set({ key, data })
      })
      .catch((e) => {
        if (!ac.signal.aborted) set({ key, error: message(e) })
      })
    return () => ac.abort()
  }, [path, key])
  return {
    ...(state?.key === key ? state : {}),
    replace: (data: T) => set({ key, data }),
    reload: () => retry((x) => x + 1),
  }
}
