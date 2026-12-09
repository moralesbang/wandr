import type { RoutePoint } from '@wandr/sharing'
import { useState } from 'react'
import { newRoutePointId } from './route-point-id.effects'
import type { RouteEditorOptions } from './use-route-editor.types'
import type { At } from './route-edits.types'
import { appendPoint, deletePoint, insertPointAfter, movePoint } from './route-edits.utils'

export const useRouteEditor = ({
  route: seed,
  newId = newRoutePointId,
  onCommit,
}: RouteEditorOptions) => {
  const [route, setRoute] = useState<RoutePoint[]>(() => [...seed])
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)
  const commit = (next: RoutePoint[]) => {
    setRoute(next)
    onCommit?.(next)
  }
  return {
    route,
    selectedPointId,
    append: (at: At) => {
      setSelectedPointId(null)
      commit(appendPoint(route, { id: newId(), ...at }))
    },
    insertAfter: (afterPointId: string, at: At) =>
      commit(insertPointAfter(route, afterPointId, { id: newId(), ...at })),
    move: (pointId: string, at: At) => commit(movePoint(route, pointId, at)),
    remove: (pointId: string) => {
      setSelectedPointId(null)
      commit(deletePoint(route, pointId))
    },
    clear: () => {
      setSelectedPointId(null)
      commit([])
    },
    toggleSelect: (pointId: string) =>
      setSelectedPointId((current) => (current === pointId ? null : pointId)),
    clearSelection: () => setSelectedPointId(null),
  }
}
