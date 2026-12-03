import { useState } from 'react'
import { useUpdateFind } from '@/api/finds/use-update-find'
import { Button } from '@/components/ui/button'
import { FindForm } from './find-form'
import type { OpenFindProps } from './open-find.types'

export const OpenFind = ({ walkId, find }: OpenFindProps) => {
  const [editing, setEditing] = useState(false)
  const { updateFind, isUpdating, error } = useUpdateFind(walkId, find.id)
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
    <section aria-labelledby="open-find-title" className="flex flex-col gap-2">
      <h2 id="open-find-title" className="type-title">
        {find.title}
      </h2>
      {find.note && <p className="whitespace-pre-wrap">{find.note}</p>}
      <Button type="button" variant="outline" className="self-start" onClick={() => setEditing(true)}>
        Edit
      </Button>
    </section>
  )
}
