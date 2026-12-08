import { PhotoMaxBytes } from '@wandr/contract'
import { describe, expect, it, vi } from 'vitest'
import { preparePhoto } from './prepare-photo.effects'

const heicFile = () => {
  const header = new Uint8Array(32)
  header.set(new TextEncoder().encode('ftypheic'), 4)
  return new File([header], 'IMG_0001.heic', { type: 'image/heic' })
}

describe('preparePhoto', () => {
  it('refuses a HEIC that is over 10 MB once converted', async () => {
    const decode = vi.fn<(file: File) => Promise<Blob | null>>(
      async () => new Blob([new Uint8Array(PhotoMaxBytes + 1)], { type: 'image/jpeg' }),
    )

    const result = await preparePhoto(heicFile(), decode)

    expect(decode).toHaveBeenCalledOnce()
    expect(result).toEqual({ kind: 'invalid', message: 'This photo is over 10 MB.' })
  })
})
