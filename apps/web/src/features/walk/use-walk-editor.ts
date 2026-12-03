import { useLocation } from '@tanstack/react-router'
import { useState } from 'react'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit } from './editor.types'
import type { Tool } from './gesture.types'
import { toolOf } from './tools.utils'

export const useWalkEditor = () => {
  const asked = useLocation({ select: (location) => toolOf(location.state) })
  const [tool, onToolChange] = useState<Tool>(asked ?? 'view')
  const [draft, setDraft] = useState<LngLat | null>(null)
  const onEdit = (edit: EditorEdit) => {
    if (edit.type === 'place-find') setDraft(edit.at)
  }
  const onCancelDraft = () => setDraft(null)
  return { tool, onToolChange, onEdit, draft, onCancelDraft }
}
