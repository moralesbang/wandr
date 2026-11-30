import type { LngLat } from './map.types'

export type RouteLineProps = {
  points: readonly LngLat[]
  /** The part of the route on the walk's link, drawn as a band under it. */
  stretch?: readonly LngLat[]
}
