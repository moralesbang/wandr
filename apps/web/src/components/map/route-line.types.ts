import type { LngLat } from './map.types'

export type RouteLineProps = {
  points: readonly LngLat[]
  stretch?: readonly LngLat[]
}
