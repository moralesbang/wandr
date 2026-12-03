export type LngLat = { lng: number; lat: number }

export type MarkerPress = {
  edits: boolean
  onTap: () => void
  onDeleteKey?: () => boolean
  onDragStart?: () => void
  onDrag?: (at: LngLat) => void
  onDragEnd?: (at: LngLat) => void
}
