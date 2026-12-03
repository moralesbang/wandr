import { useLocation } from '@tanstack/react-router'
import { useState } from 'react'
import { EditorTools } from './editor-tools'
import type { Tool } from './gesture.types'
import { toolOf } from './tools.utils'
import { MapEditor } from './map-editor'
import { WORLD_VIEW } from './walk-map.constants'
import type { WalkMapProps } from './walk-map.types'
import { ignoreEdit } from './walk-map.utils'

export const WalkMap = ({ finds, route }: WalkMapProps) => {
  const asked = useLocation({ select: (location) => toolOf(location.state) })
  const [tool, setTool] = useState<Tool>(asked ?? 'view')

  return (
    <div className="relative min-h-0 md:row-span-2">
      <div className="absolute bottom-16 left-1/2 z-10 -translate-x-1/2 md:top-4 md:bottom-auto md:left-4 md:translate-x-0">
        <EditorTools tool={tool} onChange={setTool} routeDisabled />
      </div>
      <MapEditor
        tool={tool}
        route={route}
        finds={finds}
        initialViewState={WORLD_VIEW}
        onEdit={ignoreEdit}
      />
    </div>
  )
}
