import type { Walk } from '@wandr/contract'
import { ownsFind, reservePhoto, swapPhoto } from '../db/photos.ts'
import { findWalk } from '../db/walks.ts'
import { processPhoto } from './pipeline.ts'
import { writePhoto } from './storage.ts'

export const replacePhoto = async (
  userId: string,
  walkId: string,
  findId: string,
  bytes: Uint8Array,
): Promise<Walk | null> => {
  if (!(await ownsFind(userId, walkId, findId))) return null
  const files = await processPhoto(bytes)
  const photoId = crypto.randomUUID()
  await reservePhoto(photoId)
  await writePhoto(photoId, files)
  await swapPhoto(userId, walkId, findId, photoId)
  return findWalk(userId, walkId)
}
