import type { RoutePoint } from '@wandr/sharing'
import type { ReactNode } from 'react'
import type { MapProps } from 'react-map-gl/maplibre'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit, MapFind } from './editor.types'
import type { EditorAction, Gesture, GestureTarget, Tool } from './gesture.types'

export type MapEditorProps = {
  tool: Tool
  route: readonly RoutePoint[]
  finds: readonly MapFind[]
  selectedPointId?: string | null
  draft?: LngLat | null
  openFindId?: string | null
  initialViewState: MapProps['initialViewState']
  onMoveEnd?: MapProps['onMoveEnd']
  onEdit: (edit: EditorEdit) => void
  onGesture?: (tool: Tool, target: GestureTarget, gesture: Gesture, action: EditorAction) => void
  children?: ReactNode
}

export type Drag =
  | { type: 'move-find'; findId: string; at: LngLat }
  | { type: 'move-point'; pointId: string; at: LngLat }
  | { type: 'insert-point'; afterPointId: string; at: LngLat }

export type DragAction = Extract<EditorAction, { type: Drag['type'] }>
