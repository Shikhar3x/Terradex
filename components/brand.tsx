import Link from 'next/link'
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="TerraDex home">
      <span aria-hidden />
      Terra<b>Dex</b>
    </Link>
  )
}
