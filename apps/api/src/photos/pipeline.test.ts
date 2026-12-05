import { describe, expect, test } from 'bun:test'
import sharp from 'sharp'
import { InvalidFields, TooManyRequests } from '../http/errors.ts'
import {
  carriesGps,
  hugePng,
  phoneJpeg,
  pixelAt,
  plainGif,
  plainPng,
  plainWebp,
  wideJpeg,
} from '../test/photo-fixtures.ts'
import { processPhoto, readUpload } from './pipeline.ts'

const fileOf = (bytes: Uint8Array | string, name: string) => new File([bytes], name)

describe('readUpload accepts a photo by its first bytes, whatever its name says', () => {
  test.each([
    ['a JPEG', async () => fileOf(await phoneJpeg(), 'walk.jpg'), true],
    ['a PNG named .jpg', async () => fileOf(await plainPng(), 'walk.jpg'), true],
    ['a WebP', async () => fileOf(await plainWebp(), 'walk.webp'), true],
    ['a GIF', async () => fileOf(await plainGif(), 'walk.gif'), false],
    ['text named .jpg', async () => fileOf('not an image', 'walk.jpg'), false],
    ['nothing', async () => fileOf('', 'walk.jpg'), false],
  ])('%s', async (_case, make, accepted) => {
    const file = await make()

    const result = readUpload(file)

    if (accepted) expect((await result).byteLength).toBe(file.size)
    else await expect(result).rejects.toBeInstanceOf(InvalidFields)
  })
})

describe('#42 AC2 and AC5: a phone photo is stored in two sizes with no metadata', () => {
  test('both sizes hold no location, no other metadata and no profile', async () => {
    const original = await phoneJpeg()
    expect(carriesGps((await sharp(original).metadata()).exif)).toBe(true)

    const files = await processPhoto(original)

    for (const file of [files.display, files.thumb]) {
      const metadata = await sharp(file).metadata()
      expect(metadata.format).toBe('webp')
      expect(carriesGps(metadata.exif)).toBe(false)
      expect([metadata.exif, metadata.xmp, metadata.iptc, metadata.icc]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ])
    }
  })

  test('a large photo comes out about 1600 px for viewing and 400 px for lists', async () => {
    const files = await processPhoto(await wideJpeg())

    const display = await sharp(files.display).metadata()
    const thumb = await sharp(files.thumb).metadata()
    expect([display.width, display.height]).toEqual([1600, 1067])
    expect([thumb.width, thumb.height]).toEqual([400, 267])
  })
})

describe('#42 AC6: a photo with an orientation tag is stored upright', () => {
  test('a 200x100 photo tagged 6 comes out 100x200 with its top-left corner at the top right', async () => {
    const files = await processPhoto(await phoneJpeg())

    for (const file of [files.display, files.thumb]) {
      const { width, height } = await sharp(file).metadata()
      expect([width, height]).toEqual([100, 200])
      const [red, , blue] = await pixelAt(file, width! - 3, 2)
      expect(red).toBeGreaterThan(200)
      expect(blue).toBeLessThan(60)
      const [farRed] = await pixelAt(file, 2, 2)
      expect(farRed).toBeLessThan(60)
    }
  })
})

describe('processPhoto refuses what it cannot read safely', () => {
  test('a small PNG that declares 10000 x 10000 pixels is rejected', async () => {
    const bomb = await hugePng(10_000)
    expect(bomb.byteLength).toBeLessThan(1024 * 1024)

    await expect(processPhoto(bomb)).rejects.toBeInstanceOf(InvalidFields)
  })

  test('bytes that start like a JPEG but are not one are rejected', async () => {
    const forged = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02, 0x03])

    await expect(processPhoto(forged)).rejects.toBeInstanceOf(InvalidFields)
  })
})

test('a burst of uploads has a bounded processing queue', async () => {
  const image = await hugePng(3000)
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => processPhoto(image)))
  const completed = results.filter((result) => result.status === 'fulfilled')
  const rejected = results.filter((result) => result.status === 'rejected')

  expect(completed).toHaveLength(9)
  expect(rejected).toHaveLength(1)
  expect(rejected[0]?.reason).toBeInstanceOf(TooManyRequests)
  for (const result of completed) {
    expect((await sharp(result.value.display).metadata()).format).toBe('webp')
    expect((await sharp(result.value.thumb).metadata()).format).toBe('webp')
  }
})
