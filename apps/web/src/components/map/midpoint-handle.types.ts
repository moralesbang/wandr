import type { LngLat, MarkerPress } from './map.types'

export type MidpointHandleProps = {
  at: LngLat
  label: string
  press: MarkerPress
  layer: number
  dragging?: boolean
}
