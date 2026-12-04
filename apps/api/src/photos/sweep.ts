import type { S3Client } from 'bun'
import { takeDeletion } from '../db/photos.ts'
import { bucket } from './bucket.ts'
import { erasePhoto } from './storage.ts'

export const sweepPhotos = async (client: S3Client = bucket) => {
  const failed: string[] = []
  for (;;) {
    const next = await takeDeletion(failed, (photoId) => erasePhoto(client, photoId))
    if (!next) return
    if (!next.erased) failed.push(next.photoId)
  }
}

export const sweepPhotosQuietly = () =>
  sweepPhotos().catch((error) => console.error('Photo sweep failed', error))
