import { EditorTools } from './editor-tools'
import { MapEditor } from './map-editor'
import type { WalkMapProps } from './walk-map.types'

export const WalkMap = ({
  finds,
  route,
  selectedPointId,
  draft,
  openFindId,
  tool,
  onToolChange,
  initialViewState,
  onEdit,
  children,
}: WalkMapProps) => (
  <div className="relative min-h-0 md:row-span-2">
    <div className="absolute bottom-16 left-1/2 z-10 -translate-x-1/2 md:top-4 md:bottom-auto md:left-4 md:translate-x-0">
      <EditorTools tool={tool} onChange={onToolChange} />
    </div>
    <MapEditor
      tool={tool}
      route={route}
      selectedPointId={selectedPointId}
      finds={finds}
      draft={draft}
      openFindId={openFindId}
      initialViewState={initialViewState}
      onEdit={onEdit}
    >
      {children}
    </MapEditor>
  </div>
)
