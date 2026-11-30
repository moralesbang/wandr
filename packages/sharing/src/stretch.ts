export type RoutePoint = {
  id: string
  lat: number
  lng: number
}

export type StretchEnds = {
  startId: string
  endId: string
}

// Why: architecture §5.3
export const pointsInStretch = (route: readonly RoutePoint[], ends: StretchEnds): RoutePoint[] => {
  const start = route.findIndex((point) => point.id === ends.startId)
  const end = route.findIndex((point) => point.id === ends.endId)
  if (start === -1 || end === -1 || start === end) return []
  return route.slice(Math.min(start, end), Math.max(start, end) + 1)
}
