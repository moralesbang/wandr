import { useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useCreateFind } from '@/api/finds/use-create-find'
import type { LngLat } from '@/components/map/map.types'
import { FlyTo } from '@/components/map/fly-to'
import { Skeleton } from '@/components/ui/skeleton'
import { useWalk } from '@/api/walks/use-walk'
import { usePageTitle } from '@/lib/hooks/use-page-title'
import { DeleteWalkDialog } from './delete-walk-dialog'
import type { FindMove } from './find-move.types'
import { FindMover } from './find-mover'
import { FindForm } from './find-form'
import { FindsList } from './finds-list'
import { LocationAsk } from './location-ask'
import { OpenFind } from './open-find'
import { useWalkEditor } from './use-walk-editor'
import { useWalkOpening } from './use-walk-opening'
import { WalkDetails } from './walk-details'
import { WalkMap } from './walk-map'
import { LOCATED_ZOOM } from './walk-opening.constants'

export const WalkScreen = () => {
  const { walkId } = useParams({ from: '/_journal/walks/$walkId' })
  const walk = useWalk(walkId)
  usePageTitle(walk.title)
  const editor = useWalkEditor()
  const opening = useWalkOpening(walkId)
  const [answered, setAnswered] = useState(false)
  const [here, setHere] = useState<LngLat | null>(null)
  const openFind = walk.finds.find(({ id }) => id === editor.openFindId)
  const [move, setMove] = useState<FindMove | null>(null)
  const { createFind, isCreating, error: createError, resetCreate } = useCreateFind(walkId)
  const { draft } = editor
  useEffect(() => {
    if (!draft) resetCreate()
  }, [draft, resetCreate])
  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_var(--spacing-panel)] md:grid-rows-[auto_minmax(0,1fr)]">
      <WalkDetails walk={walk} />
      {opening.pending ? (
        <Skeleton aria-hidden className="rounded-none md:row-span-2" />
      ) : (
        <WalkMap
          finds={walk.finds}
          route={walk.route}
          {...editor}
          initialViewState={opening.view}
          onEdit={(edit) => {
            if (edit.type === 'move-find')
              setMove((last) => ({ id: (last?.id ?? 0) + 1, findId: edit.findId, at: edit.at }))
            else editor.onEdit(edit)
          }}
        >
          <FlyTo at={here} zoom={LOCATED_ZOOM} />
        </WalkMap>
      )}
      <div className="flex max-h-[40dvh] flex-col gap-4 overflow-y-auto border-t px-4 py-3 md:col-start-2 md:row-start-2 md:max-h-none md:border-l">
        {opening.asks && !answered && (
          <LocationAsk onLocated={setHere} onDone={() => setAnswered(true)} />
        )}
        {move && <FindMover key={move.id} walkId={walkId} move={move} />}
        {draft && (
          <FindForm
            isSaving={isCreating}
            failed={createError !== null}
            onSave={(note) => {
              createFind(
                { lat: draft.lat, lng: draft.lng, note },
                { onSuccess: editor.onCancelDraft },
              )
            }}
            onCancel={editor.onCancelDraft}
          />
        )}
        {openFind && (
          <OpenFind
            key={openFind.id}
            walkId={walkId}
            find={openFind}
            onClose={editor.onCloseFind}
          />
        )}
        <FindsList finds={walk.finds} openFindId={editor.openFindId} onOpen={editor.onOpenFind} />
        <DeleteWalkDialog walk={walk} />
      </div>
    </div>
  )
}
