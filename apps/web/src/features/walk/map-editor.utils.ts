import type { RoutePoint } from '@wandr/sharing'
import type { EditorAction, Tool } from './gesture.types'
import { INSERTING } from './map-editor.constants'
import type { Drag, DragAction } from './map-editor.types'
import { insertPointAfter, movePoint } from './route-edits.utils'

export const isDrag = (action: EditorAction): action is DragAction =>
  action.type === 'move-find' || action.type === 'move-point' || action.type === 'insert-point'

export const routeWithDrag = (
  route: readonly RoutePoint[],
  drag: Drag | null,
): readonly RoutePoint[] => {
  if (drag?.type === 'move-point') return movePoint(route, drag.pointId, drag.at)
  if (drag?.type === 'insert-point') {
    return insertPointAfter(route, drag.afterPointId, { id: INSERTING, ...drag.at })
  }
  return route
}

// Where hit areas overlap, the higher layer takes the press: what the tool edits sits on top.
export const layers = (tool: Tool) =>
  tool === 'route' ? { handle: 1, find: 2, point: 3 } : { handle: 1, point: 2, find: 3 }
