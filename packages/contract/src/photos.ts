import { z } from 'zod'

export const PhotoMaxBytes = 10 * 1024 * 1024
export const PhotoMessage = 'Choose a JPEG, PNG or WebP photo of 10 MB or less.'

export const PhotoUpload = z
  .object({
    photo: z
      .file(PhotoMessage)
      .max(PhotoMaxBytes, PhotoMessage)
      .meta({ type: 'string', format: 'binary' }),
  })
  .meta({ id: 'PhotoUpload' })
export type PhotoUpload = z.infer<typeof PhotoUpload>

export const PhotoSize = z.enum(['display', 'thumb'])
export type PhotoSize = z.infer<typeof PhotoSize>

const hasBytes = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte)

export const photoMediaType = (bytes: Uint8Array) => {
  if (hasBytes(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (hasBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (hasBytes(bytes, [0x52, 0x49, 0x46, 0x46]) && hasBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp'
  }
  return null
}
