import { isNotFound, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import type { LngLat } from '@/components/map/map.types'
import { FlyTo } from '@/components/map/fly-to'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSaveRoute } from '@/api/walks/use-save-route'
import { useWalk } from '@/api/walks/use-walk'
import { usePageTitle } from '@/lib/hooks/use-page-title'
import { ClearRouteDialog } from './clear-route-dialog'
import { DeleteWalkDialog } from './delete-walk-dialog'
import type { FindMove } from './find-move.types'
import { FindMover } from './find-mover'
import { FindsList } from './finds-list'
import { LocationAsk } from './location-ask'
import { NewFindForm } from './new-find-form'
import { OpenFind } from './open-find'
import { SaveFailedAlert } from './save-failed-alert'
import { useRouteEditor } from './use-route-editor'
import { useWalkEditor } from './use-walk-editor'
import { useWalkOpening } from './use-walk-opening'
import { WalkDetails } from './walk-details'
import { WalkMap } from './walk-map'
import { LOCATED_ZOOM } from './walk-opening.constants'

export const WalkScreen = () => {
  const { walkId } = useParams({ from: '/_journal/walks/$walkId' })
  const walk = useWalk(walkId)
  usePageTitle(walk.title)
  const { saveRoute, error: saveError } = useSaveRoute(walkId)
  if (isNotFound(saveError)) throw saveError
  const routeEditor = useRouteEditor({ route: walk.route, onCommit: (route) => saveRoute(route) })
  const editor = useWalkEditor(routeEditor.clearSelection)
  const opening = useWalkOpening(walkId)
  const [answered, setAnswered] = useState(false)
  const [here, setHere] = useState<LngLat | null>(null)
  const openFind = walk.finds.find(({ id }) => id === editor.openFindId)
  const [move, setMove] = useState<FindMove | null>(null)
  const { draft } = editor
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_var(--spacing-panel)] md:grid-rows-[auto_minmax(0,1fr)]">
      <WalkDetails walk={walk} />
      {opening.pending ? (
        <Skeleton aria-hidden className="rounded-none md:row-span-2" />
      ) : (
        <WalkMap
          finds={walk.finds}
          route={routeEditor.route}
          selectedPointId={routeEditor.selectedPointId}
          {...editor}
          initialViewState={opening.view}
          onEdit={(edit) => {
            if (edit.type === 'move-find')
              setMove((last) => ({ id: (last?.id ?? 0) + 1, findId: edit.findId, at: edit.at }))
            else if (edit.type === 'select-point') routeEditor.toggleSelect(edit.pointId)
            else if (edit.type === 'append-point') routeEditor.append(edit.at)
            else if (edit.type === 'move-point') routeEditor.move(edit.pointId, edit.at)
            else if (edit.type === 'insert-point')
              routeEditor.insertAfter(edit.afterPointId, edit.at)
            else if (edit.type === 'delete-point') routeEditor.remove(edit.pointId)
            else editor.onEdit(edit)
          }}
        >
          <FlyTo at={here} zoom={LOCATED_ZOOM} />
        </WalkMap>
      )}
      <div className="flex max-h-[40dvh] flex-col gap-4 overflow-y-auto border-t px-4 py-3 md:col-start-2 md:row-start-2 md:max-h-none md:border-l">
        {editor.tool === 'route' && routeEditor.selectedPointId && (
          <Button
            variant="destructive"
            onClick={() => routeEditor.remove(routeEditor.selectedPointId!)}
          >
            Delete point
          </Button>
        )}
        {editor.tool === 'route' && (
          <ClearRouteDialog
            disabled={routeEditor.route.length === 0}
            onClear={routeEditor.clear}
          />
        )}
        {saveError && <SaveFailedAlert onRetry={() => saveRoute(routeEditor.route)} />}
        {opening.asks && !answered && (
          <LocationAsk onLocated={setHere} onDone={() => setAnswered(true)} />
        )}
        {move && <FindMover key={move.id} walkId={walkId} move={move} />}
        {draft && (
          <NewFindForm
            walkId={walkId}
            at={draft}
            onCancel={editor.onCancelDraft}
            onOpenFind={editor.onOpenFind}
          />
        )}
        {openFind && (
          <OpenFind
            key={openFind.id}
            walkId={walkId}
            find={openFind}
            draftNote={editor.draftNote}
            onClose={editor.onCloseFind}
          />
        )}
        <FindsList finds={walk.finds} openFindId={editor.openFindId} onOpen={editor.onOpenFind} />
        <DeleteWalkDialog walk={walk} />
      </div>
    </div>
  )
}
