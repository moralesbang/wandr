import type { StretchEnd } from './stretch.types'

export type StretchControlsProps = {
  /** How many points the route has. */
  total: number
  /** Each end's index on the route, or null while it isn't set. */
  start: number | null
  end: number | null
  onMove: (end: StretchEnd, index: number) => void
}
