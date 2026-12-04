import sharp from 'sharp'

export const PHONE_WIDTH = 200
export const PHONE_HEIGHT = 100
export const RED_CORNER = 20

const phoneRaw = () => {
  const raw = Buffer.alloc(PHONE_WIDTH * PHONE_HEIGHT * 3)
  for (let y = 0; y < PHONE_HEIGHT; y++) {
    for (let x = 0; x < PHONE_WIDTH; x++) {
      const index = (y * PHONE_WIDTH + x) * 3
      const red = x < RED_CORNER && y < RED_CORNER
      raw[index] = red ? 255 : 0
      raw[index + 2] = red ? 0 : 255
    }
  }
  return sharp(raw, { raw: { width: PHONE_WIDTH, height: PHONE_HEIGHT, channels: 3 } })
}

export const phoneJpeg = () =>
  phoneRaw()
    .withMetadata({ orientation: 6 })
    .withExif({
      IFD0: { Make: 'Test' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '51/1 30/1 0/1',
        GPSLongitudeRef: 'W',
        GPSLongitude: '0/1 7/1 0/1',
      },
    })
    .jpeg()
    .toBuffer()

export const plainPng = () => phoneRaw().png().toBuffer()

export const plainWebp = () => phoneRaw().webp().toBuffer()

export const plainGif = () => phoneRaw().gif().toBuffer()

export const hugePng = (edge: number) =>
  sharp({ create: { width: edge, height: edge, channels: 3, background: '#000' } })
    .png({ compressionLevel: 9 })
    .toBuffer()

export const wideJpeg = () =>
  sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#036' } })
    .jpeg()
    .toBuffer()

export const pixelAt = async (image: Buffer, x: number, y: number) => {
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true })
  const index = (y * info.width + x) * info.channels
  return [data[index], data[index + 1], data[index + 2]]
}

const GPS_IFD_TAG = [Buffer.from([0x88, 0x25]), Buffer.from([0x25, 0x88])]

export const carriesGps = (exif: Buffer | undefined) =>
  exif !== undefined && GPS_IFD_TAG.some((tag) => exif.includes(tag))

export const upload = (bytes: Uint8Array, name = 'photo.jpg', type = 'image/jpeg') => {
  const form = new FormData()
  form.set('photo', new File([bytes], name, { type }))
  return form
}
