import type { ReactNode } from 'react'
import type { LngLat, MarkerPress } from './map.types'

export type MapHandleProps = {
  at: LngLat
  label: string
  press: MarkerPress
  /** Stacking among overlays: where hit areas overlap, the higher one takes the press. */
  layer: number
  pressed?: boolean
  children: ReactNode
}
