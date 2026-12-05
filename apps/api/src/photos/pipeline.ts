import { PhotoMessage } from '@wandr/contract'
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

const hasBytes = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte)

const isSupportedImage = (bytes: Uint8Array) =>
  hasBytes(bytes, [0xff, 0xd8, 0xff]) ||
  hasBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
  (hasBytes(bytes, [0x52, 0x49, 0x46, 0x46]) && hasBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8))

export const readUpload = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!isSupportedImage(bytes)) throw rejected()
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
