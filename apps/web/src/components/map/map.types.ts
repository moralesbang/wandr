export type LngLat = { lng: number; lat: number }

export type MarkerPress = {
  edits: boolean
  onTap: () => void
  // Why: DEC-WEB-009
  onDeleteKey?: () => boolean
  onDragStart?: () => void
  onDrag?: (at: LngLat) => void
  onDragEnd?: (at: LngLat) => void
}
