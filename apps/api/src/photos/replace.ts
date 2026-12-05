import type { Walk } from '@wandr/contract'
import { ownsFind, swapPhoto } from '../db/photos.ts'
import { findWalk } from '../db/walks.ts'
import { storeUploadedPhoto } from './upload.ts'

export const replacePhoto = async (
  userId: string,
  walkId: string,
  findId: string,
  bytes: Uint8Array,
): Promise<Walk | null> => {
  if (!(await ownsFind(userId, walkId, findId))) return null
  await storeUploadedPhoto(bytes, (photoId) => swapPhoto(userId, walkId, findId, photoId))
  return findWalk(userId, walkId)
}
