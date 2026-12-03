import type { LngLat } from '@/components/map/map.types'

export type FindMove = { id: number; findId: string; at: LngLat }

export type FindMoverProps = {
  walkId: string
  move: FindMove
}
