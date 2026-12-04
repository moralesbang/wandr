import type { LngLat } from '@/components/map/map.types'

export type LocationAskProps = {
  onLocated: (at: LngLat) => void
  onDone: () => void
}
