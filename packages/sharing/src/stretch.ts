import type { RoutePoint } from './route-point.ts'

export type { RoutePoint }

export type StretchEnds = {
  startId: string
  endId: string
}

export const pointsInStretch = (route: readonly RoutePoint[], ends: StretchEnds): RoutePoint[] => {
  const start = route.findIndex((point) => point.id === ends.startId)
  const end = route.findIndex((point) => point.id === ends.endId)
  if (start === -1 || end === -1 || start === end) return []
  return route.slice(Math.min(start, end), Math.max(start, end) + 1)
}
