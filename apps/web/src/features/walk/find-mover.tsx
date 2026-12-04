import { useEffect, useRef } from 'react'
import { useUpdateFind } from '@/api/finds/use-update-find'
import type { FindMoverProps } from './find-move.types'
import { SaveFailedAlert } from './save-failed-alert'

export const FindMover = ({ walkId, move }: FindMoverProps) => {
  const { updateFind, error } = useUpdateFind(walkId, move.findId)
  const sent = useRef(false)
  const send = () => updateFind({ lat: move.at.lat, lng: move.at.lng })
  useEffect(() => {
    if (sent.current) return
    sent.current = true
    send()
  })
  return error ? <SaveFailedAlert onRetry={send} /> : null
}
