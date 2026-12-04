import { EditorTools } from './editor-tools'
import { MapEditor } from './map-editor'
import { WORLD_VIEW } from './walk-map.constants'
import type { WalkMapProps } from './walk-map.types'

export const WalkMap = ({
  finds,
  route,
  draft,
  openFindId,
  tool,
  onToolChange,
  onEdit,
}: WalkMapProps) => (
  <div className="relative min-h-0 md:row-span-2">
    <div className="absolute bottom-16 left-1/2 z-10 -translate-x-1/2 md:top-4 md:bottom-auto md:left-4 md:translate-x-0">
      <EditorTools tool={tool} onChange={onToolChange} routeDisabled />
    </div>
    <MapEditor
      tool={tool}
      route={route}
      finds={finds}
      draft={draft}
      openFindId={openFindId}
      initialViewState={WORLD_VIEW}
      onEdit={onEdit}
    />
  </div>
)
