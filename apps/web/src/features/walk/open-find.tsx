import { useEffect, useRef, useState } from 'react'
import { useUpdateFind } from '@/api/finds/use-update-find'
import { Button } from '@/components/ui/button'
import { DeleteFindDialog } from './delete-find-dialog'
import { FindForm } from './find-form'
import type { OpenFindProps } from './open-find.types'
import { useOpener } from './use-opener'

export const OpenFind = ({ walkId, find, onClose }: OpenFindProps) => {
  const [editing, setEditing] = useState(false)
  const focusOpener = useOpener()
  const section = useRef<HTMLElement>(null)
  const edit = useRef<HTMLButtonElement>(null)
  const edited = useRef(false)
  const { updateFind, isUpdating, error, resetUpdate } = useUpdateFind(walkId, find.id)
  useEffect(() => {
    section.current?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (!editing) resetUpdate()
  }, [editing, resetUpdate])
  useEffect(() => {
    if (editing) edited.current = true
    else if (edited.current) edit.current?.focus()
  }, [editing])
  if (editing) {
    return (
      <FindForm
        initialNote={find.note ?? ''}
        isSaving={isUpdating}
        failed={error !== null}
        onSave={(note) => updateFind({ note }, { onSuccess: () => setEditing(false) })}
        onCancel={() => setEditing(false)}
      />
    )
  }
  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby="open-find-title"
      className="flex flex-col gap-2 outline-none"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.contains(event.target as Node)) return
        event.preventDefault()
        onClose()
        focusOpener()
      }}
    >
      <h2 id="open-find-title" className="type-title">
        {find.title}
      </h2>
      {find.note && <p className="whitespace-pre-wrap">{find.note}</p>}
      <div className="flex gap-2">
        <Button ref={edit} type="button" variant="outline" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <DeleteFindDialog walkId={walkId} findId={find.id} />
      </div>
    </section>
  )
}
