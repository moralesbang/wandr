import { useLocation } from '@tanstack/react-router'
import { useState } from 'react'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit } from './editor.types'
import type { Tool } from './gesture.types'
import { toolOf } from './tools.utils'

export const useWalkEditor = (onToolChanged?: () => void) => {
  const asked = useLocation({ select: (location) => toolOf(location.state) })
  const [tool, setTool] = useState<Tool>(asked ?? 'view')
  const [draft, setDraft] = useState<LngLat | null>(null)
  const [openFind, setOpenFind] = useState<{ id: string; draftNote?: string } | null>(null)
  const onToolChange = (next: Tool) => {
    if (next !== tool) {
      setDraft(null)
      onToolChanged?.()
    }
    setTool(next)
  }
  const onOpenFind = (findId: string, draftNote?: string) => {
    setDraft(null)
    setOpenFind({ id: findId, draftNote })
  }
  const onEdit = (edit: EditorEdit) => {
    if (edit.type === 'place-find') {
      setOpenFind(null)
      setDraft(edit.at)
    }
    if (edit.type === 'open-find') onOpenFind(edit.findId)
  }
  const onCancelDraft = () => setDraft(null)
  const onCloseFind = () => setOpenFind(null)
  return {
    tool,
    onToolChange,
    onEdit,
    draft,
    onCancelDraft,
    openFindId: openFind?.id ?? null,
    draftNote: openFind?.draftNote,
    onOpenFind,
    onCloseFind,
  }
}
