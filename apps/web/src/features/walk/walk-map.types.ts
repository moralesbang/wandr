import type { Walk } from '@wandr/contract'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit, MapFind } from './editor.types'
import type { Tool } from './gesture.types'

export type WalkMapProps = {
  finds: readonly MapFind[]
  route: Walk['route']
  draft: LngLat | null
  openFindId: string | null
  tool: Tool
  onToolChange: (tool: Tool) => void
  onEdit: (edit: EditorEdit) => void
}
