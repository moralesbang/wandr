import type { LngLat } from '@/components/map/map.types'

export type MapFind = { id: string; title: string; lng: number; lat: number }

/** What the walker did, with where on the map it happened when that matters. */
export type EditorEdit =
  | { type: 'place-find'; at: LngLat }
  | { type: 'open-find'; findId: string }
  | { type: 'move-find'; findId: string; at: LngLat }
  | { type: 'append-point'; at: LngLat }
  | { type: 'select-point'; pointId: string }
  | { type: 'move-point'; pointId: string; at: LngLat }
  | { type: 'insert-point'; afterPointId: string; at: LngLat }
  | { type: 'delete-point'; pointId: string }
