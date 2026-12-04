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
