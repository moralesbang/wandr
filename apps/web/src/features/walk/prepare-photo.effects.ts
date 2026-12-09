import { PhotoMaxBytes, photoMediaType } from '@wandr/contract'
import type { PreparedPhoto } from './photo-selection.types'

const invalidType = 'Use a JPEG, PNG or WebP photo.'
const tooBig = 'This photo is over 10 MB.'

const isHeic = (bytes: Uint8Array) => {
  const header = new TextDecoder('iso-8859-1').decode(bytes)
  if (header.slice(4, 8) !== 'ftyp') return false
  const heicBrand = /^he(?:i[cxms]|v[cxms])$/
  const compatible = header.slice(16).match(/.{4}/g) ?? []
  return [header.slice(8, 12), ...compatible].some((brand) => heicBrand.test(brand))
}

export const decodeHeicToJpeg = async (file: File): Promise<Blob | null> => {
  const url = URL.createObjectURL(new Blob([file], { type: 'image/heic' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 3000 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const jpeg = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    )
    return jpeg?.type === 'image/jpeg' ? jpeg : null
  } finally {
    URL.revokeObjectURL(url)
  }
}

const convertHeic = async (file: File, decode: (file: File) => Promise<Blob | null>) => {
  const jpeg = await decode(file)
  if (jpeg?.type !== 'image/jpeg') return null
  return new File([jpeg], file.name.replace(/(?:\.[^.]+)?$/, '.jpg'), { type: jpeg.type })
}

export const preparePhoto = async (
  original: File,
  decode: (file: File) => Promise<Blob | null> = decodeHeicToJpeg,
): Promise<PreparedPhoto> => {
  if (original.size > PhotoMaxBytes) return { kind: 'invalid', message: tooBig }
  try {
    const header = new Uint8Array(await original.slice(0, 64).arrayBuffer())
    const type = photoMediaType(header)
    const file = type
      ? original.type === type
        ? original
        : new File([original], original.name, { type })
      : isHeic(header)
        ? await convertHeic(original, decode)
        : null
    if (!file) return { kind: 'invalid', message: invalidType }
    if (file.size > PhotoMaxBytes) return { kind: 'invalid', message: tooBig }
    return { kind: 'selected', file }
  } catch {
    return { kind: 'invalid', message: invalidType }
  }
}
