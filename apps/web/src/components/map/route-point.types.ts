import type { LngLat, MarkerPress } from './map.types'

export type RoutePointProps = {
  at: LngLat
  label: string
  press: MarkerPress
  layer: number
  selected?: boolean
  dragging?: boolean
}
