import { approximateCoordinate, imageLimit } from './schema'
export type Area = { x: number; y: number; w: number; h: number }
export async function compress(
  source: Blob | HTMLVideoElement,
  area: Area = { x: 0, y: 0, w: 1, h: 1 },
) {
  if (
    source instanceof Blob &&
    (!['image/png', 'image/webp', 'image/jpeg'].includes(source.type) || source.size > 24000000)
  )
    throw Error('Choose a JPEG, WebP or PNG smaller than 24 MB.')
  const input = source instanceof Blob ? await createImageBitmap(source) : source
  try {
    const w = input instanceof HTMLVideoElement ? input.videoWidth : input.width,
      h = input instanceof HTMLVideoElement ? input.videoHeight : input.height
    if (w * h > 64000000 || Math.min(w * area.w, h * area.h) < 48)
      throw Error('Choose a larger area or a photo up to 64 megapixels.')
    const scale = Math.min(1, 1600 / Math.max(w * area.w, h * area.h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * area.w * scale)
    canvas.height = Math.round(h * area.h * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Photo processing unavailable.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(
      input,
      w * area.x,
      h * area.y,
      w * area.w,
      h * area.h,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    for (const quality of [0.86, 0.73, 0.58]) {
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
      if (blob && blob.size <= imageLimit) return blob
    }
    throw Error('Try a smaller photo.')
  } finally {
    if (input instanceof ImageBitmap) input.close()
  }
}
export function locate() {
  return new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error('Location unavailable.'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          latitude: approximateCoordinate(coords.latitude),
          longitude: approximateCoordinate(coords.longitude),
        }),
      () => reject(Error('Could not get location. Retry or continue with location off.')),
      { timeout: 8000 },
    )
  })
}
export const stopStream = (stream?: MediaStream | null) =>
  stream?.getTracks().forEach((track) => track.stop())
