import type { LngLat } from '@/components/map/map.types'

export type NewFindFormProps = {
  walkId: string
  at: LngLat
  onCancel: () => void
  onOpenFind: (id: string, draftNote?: string) => void
}
