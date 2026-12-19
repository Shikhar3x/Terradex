import sharp from 'sharp'
import { Problem } from './access'
import { audioLimit, imageLimit } from './schema'
export async function photo(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.type !== 'image/jpeg' || !file.size || file.size > imageLimit)
    throw new Problem(400, 'Use a JPEG photo up to 1.8 MB.')
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 5000000,
      failOn: 'error',
    })
    const m = await image.metadata()
    if (m.format !== 'jpeg' || Math.min(m.height, m.width) < 48) throw Error()
    const bytes = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 84 })
      .toBuffer()
    if (bytes.length > imageLimit) throw Error()
    return bytes
  } catch {
    throw new Problem(400, 'Invalid photo. Choose a smaller, clear image.')
  }
}
export async function recording(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size || file.size > audioLimit)
    throw new Problem(400, 'Use a recording up to 3 MB.')
  const type = file.type.split(';')[0],
    bytes = Buffer.from(await file.arrayBuffer())
  const ext =
    type === 'audio/webm' && bytes.subarray(0, 4).toString('hex') === '1a45dfa3'
      ? 'webm'
      : type === 'audio/mp4' && bytes.subarray(4, 8).toString() === 'ftyp'
        ? 'mp4'
        : type === 'audio/ogg' && bytes.subarray(0, 4).toString() === 'OggS'
          ? 'ogg'
          : null
  if (!ext) throw new Problem(400, 'Unsupported audio. Record WebM, Ogg or MP4, or type your question.')
  return { type, bytes, ext }
}
