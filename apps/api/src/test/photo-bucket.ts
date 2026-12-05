import { S3Client } from 'bun'
import { env } from '../env.ts'
import { bucket } from '../photos/bucket.ts'
import { processPhoto } from '../photos/pipeline.ts'
import { photoKey, writePhoto } from '../photos/storage.ts'
import { plainPng } from './photo-fixtures.ts'

export const keysOf = async (photoId: string) => {
  const { contents } = await bucket.list({ prefix: `photos/${photoId}/` })
  return (contents ?? []).map(({ key }) => key).toSorted()
}

export const bothKeys = (photoId: string) => [
  photoKey(photoId, 'display'),
  photoKey(photoId, 'thumb'),
]

export const storePhoto = async (photoId = crypto.randomUUID()) => {
  await writePhoto(photoId, await processPhoto(await plainPng()))
  return photoId
}

export const bucketWithoutBucket = () =>
  new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: `${env.S3_BUCKET}-missing`,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  })
