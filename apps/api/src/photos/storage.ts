import type { PhotoSize } from '@wandr/contract'
import type { S3Client } from 'bun'
import { bucket } from './bucket.ts'
import type { PhotoFiles } from './pipeline.ts'

const PHOTO_SIZES: PhotoSize[] = ['display', 'thumb']

export const photoKey = (photoId: string, size: PhotoSize) => `photos/${photoId}/${size}.webp`

export const writePhoto = async (photoId: string, { display, thumb }: PhotoFiles) => {
  await bucket.write(photoKey(photoId, 'display'), display)
  await bucket.write(photoKey(photoId, 'thumb'), thumb)
}

export const readPhoto = async (photoId: string, size: PhotoSize) => {
  const file = bucket.file(photoKey(photoId, size))
  return (await file.exists()) ? new Uint8Array(await file.arrayBuffer()) : null
}

export const erasePhoto = async (client: S3Client, photoId: string) => {
  await Promise.all(PHOTO_SIZES.map((size) => client.delete(photoKey(photoId, size))))
}
