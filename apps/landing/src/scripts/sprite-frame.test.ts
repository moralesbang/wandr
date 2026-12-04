import { describe, expect, it } from 'vitest'
import { spriteFrame } from './sprite-frame'

describe('spriteFrame', () => {
  it('reads the sheet twelve frames to a row', () => {
    expect(spriteFrame(0, 164, 112)).toBe('0px 0px')
    expect(spriteFrame(11, 164, 112)).toBe('-1804px 0px')
    expect(spriteFrame(12, 164, 112)).toBe('0px -112px')
    expect(spriteFrame(10, 123, 84)).toBe('-1230px 0px')
  })
})
