import type { StretchEnd } from './stretch.types'

export type StretchControlsProps = {
  total: number
  start: number | null
  end: number | null
  onMove: (end: StretchEnd, index: number) => void
}
