import type { S3Client } from 'bun'
import { takeDeletion, trackedPhotoIds, trackUnclaimedPhoto } from '../db/photos.ts'
import { isUuid } from '../db/walks.ts'
import { bucket } from './bucket.ts'
import { erasePhoto } from './storage.ts'

const DELETE_TIMEOUT_MS = 10_000

const eraseWithTimeout = async (client: S3Client, photoId: string) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      erasePhoto(client, photoId),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Photo deletion timed out: ${photoId}`)),
          DELETE_TIMEOUT_MS,
        )
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

export const sweepPhotos = async (client: S3Client = bucket) => {
  const failed: string[] = []
  for (;;) {
    const next = await takeDeletion(failed, (photoId) => eraseWithTimeout(client, photoId))
    if (!next) return
    if (!next.erased) failed.push(next.photoId)
  }
}

let runningSweep: Promise<void> | null = null

export const sweepPhotosQuietly = () => {
  runningSweep ??= sweepPhotos()
    .catch((error) => console.error('Photo sweep failed', error))
    .finally(() => {
      runningSweep = null
    })
  return runningSweep
}

export const recoverOrphanPhotos = async (client: S3Client = bucket, prefix = 'photos/') => {
  let continuationToken: string | undefined
  for (;;) {
    const page = await client.list({ prefix, continuationToken })
    const ids = new Set<string>()
    for (const { key } of page.contents ?? []) {
      const photoId = /^photos\/([^/]+)\/(display|thumb)\.webp$/.exec(key)?.[1]
      if (photoId && isUuid(photoId)) ids.add(photoId)
    }
    const tracked = await trackedPhotoIds([...ids])
    for (const photoId of ids) {
      if (!tracked.has(photoId)) await trackUnclaimedPhoto(photoId)
    }
    if (!page.isTruncated) break
    if (!page.nextContinuationToken)
      throw new Error('Photo listing ended without a continuation token')
    continuationToken = page.nextContinuationToken
  }
  await sweepPhotos(client)
}

let runningRecovery: Promise<void> | null = null

export const recoverOrphanPhotosQuietly = () => {
  runningRecovery ??= recoverOrphanPhotos()
    .catch((error) => console.error('Photo recovery failed', error))
    .finally(() => {
      runningRecovery = null
    })
  return runningRecovery
}
