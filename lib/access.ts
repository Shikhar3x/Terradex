export function configured() {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY)
}
export function allowed(id: string) {
  if (!id) return false
  if (process.env.TERRADEX_ACCESS === 'authenticated') return true
  return (process.env.TERRADEX_ALLOWED_USER_IDS || '')
    .split(',')
    .map((x) => x.trim())
    .includes(id)
}
export function missing() {
  return [
    'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
    'CLERK_SECRET_KEY',
    ...(process.env.TERRADEX_ACCESS === 'authenticated' ? [] : ['TERRADEX_ALLOWED_USER_IDS']),
    'MONGODB_URI',
    'OPENAI_API_KEY',
  ].filter((k) => !process.env[k]?.trim())
}
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
