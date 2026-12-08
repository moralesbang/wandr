import { PhotoMaxBytes, PhotoMessage } from '@wandr/contract'
import { bodyLimit } from 'hono/body-limit'
import { ExpiredPhotoClaim, reservePhoto, trackUnclaimedPhoto } from '../db/photos.ts'
import { InvalidFields } from '../http/errors.ts'
import { processPhoto } from './pipeline.ts'
import { writePhoto } from './storage.ts'

const MULTIPART_OVERHEAD = 64 * 1024

export const uploadLimit = bodyLimit({
  maxSize: PhotoMaxBytes + MULTIPART_OVERHEAD,
  onError: () => {
    throw new InvalidFields([{ path: ['photo'], message: PhotoMessage }])
  },
})

export const storeUploadedPhoto = async <Result>(
  bytes: Uint8Array,
  attach: (photoId: string) => Promise<Result>,
): Promise<Result> => {
  const files = await processPhoto(bytes)
  const photoId = crypto.randomUUID()
  await reservePhoto(photoId)
  await writePhoto(photoId, files)
  try {
    return await attach(photoId)
  } catch (error) {
    if (error instanceof ExpiredPhotoClaim) await trackUnclaimedPhoto(photoId)
    throw error
  }
}
