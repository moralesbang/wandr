import { photoMediaType, PhotoMessage } from '@wandr/contract'
import sharp, { type Sharp } from 'sharp'
import { InvalidFields, TooManyRequests } from '../http/errors.ts'

sharp.cache(false)

const MAX_PIXELS = 50_000_000
const DISPLAY_EDGE = 1600
const THUMB_EDGE = 400
const MAX_WAITING = 8

let processing = false
const waiting: Array<() => void> = []

const waitForTurn = async () => {
  if (!processing) {
    processing = true
    return
  }
  if (waiting.length === MAX_WAITING) throw new TooManyRequests(1)
  await new Promise<void>((resolve) => waiting.push(resolve))
}

const releaseTurn = () => {
  const next = waiting.shift()
  if (next) next()
  else processing = false
}

export type PhotoFiles = { display: Buffer; thumb: Buffer }

const rejected = () => new InvalidFields([{ path: ['photo'], message: PhotoMessage }])

export const readUpload = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (photoMediaType(bytes) === null) throw rejected()
  return bytes
}

const render = (image: Sharp, edge: number) =>
  image
    .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
    .webp()
    .toBuffer()

export const processPhoto = async (bytes: Uint8Array): Promise<PhotoFiles> => {
  await waitForTurn()
  try {
    const upright = sharp(bytes, {
      limitInputPixels: MAX_PIXELS,
      failOn: 'error',
      sequentialRead: true,
    }).rotate()
    const display = await render(upright, DISPLAY_EDGE)
    const thumb = await render(sharp(display), THUMB_EDGE)
    return { display, thumb }
  } catch {
    throw rejected()
  } finally {
    releaseTurn()
  }
}
