import type { LngLat, MarkerPress } from './map.types'

export type FindMarkerProps = {
  at: LngLat
  title: string
  press: MarkerPress
  layer: number
  open?: boolean
  dragging?: boolean
  draft?: boolean
}
