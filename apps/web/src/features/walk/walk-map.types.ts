import type { Walk } from '@wandr/contract'
import type { ReactNode } from 'react'
import type { MapProps } from 'react-map-gl/maplibre'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit, MapFind } from './editor.types'
import type { Tool } from './gesture.types'

export type WalkMapProps = {
  finds: readonly MapFind[]
  route: Walk['route']
  selectedPointId?: string | null
  draft: LngLat | null
  openFindId: string | null
  tool: Tool
  onToolChange: (tool: Tool) => void
  initialViewState: MapProps['initialViewState']
  onEdit: (edit: EditorEdit) => void
  children?: ReactNode
}
