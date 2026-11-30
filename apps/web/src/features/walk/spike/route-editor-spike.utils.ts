import type { RoutePoint } from '@wandr/sharing'
import type { EditorAction, Gesture, GestureTarget, Tool } from '../gesture.types'

// Ten points about 60 px apart at zoom 16: a point and its handle sit about 30 px apart. Each
// point takes its ID from `newId`, so building the route stays apart from making IDs.
export const sampleRoute = (
  center: { longitude: number; latitude: number },
  newId: () => string,
): RoutePoint[] =>
  Array.from({ length: 10 }, (_, index) => ({
    id: newId(),
    lng: center.longitude + (index - 4.5) * 0.0013,
    lat: center.latitude + (index % 2 === 0 ? 0.0004 : -0.0004),
  }))

export const describe = (
  tool: Tool,
  target: GestureTarget,
  gesture: Gesture,
  action: EditorAction,
) => `${tool} · ${gesture} on ${target.kind} → ${action.type}`
