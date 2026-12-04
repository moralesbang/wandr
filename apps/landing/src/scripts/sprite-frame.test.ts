import { describe, expect, it } from 'vitest'
import { spriteFrame } from './sprite-frame'

describe('spriteFrame', () => {
  it('reads the sheet ten frames to a row', () => {
    expect(spriteFrame(0, 128, 112)).toBe('0px 0px')
    expect(spriteFrame(9, 128, 112)).toBe('-1152px 0px')
    expect(spriteFrame(10, 128, 112)).toBe('0px -112px')
    expect(spriteFrame(24, 96, 84)).toBe('-384px -168px')
  })
})
