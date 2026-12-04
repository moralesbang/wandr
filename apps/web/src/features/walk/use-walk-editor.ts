import { useLocation } from '@tanstack/react-router'
import { useState } from 'react'
import type { LngLat } from '@/components/map/map.types'
import type { EditorEdit } from './editor.types'
import type { Tool } from './gesture.types'
import { toolOf } from './tools.utils'

export const useWalkEditor = () => {
  const asked = useLocation({ select: (location) => toolOf(location.state) })
  const [tool, setTool] = useState<Tool>(asked ?? 'view')
  const [draft, setDraft] = useState<LngLat | null>(null)
  const [openFindId, setOpenFindId] = useState<string | null>(null)
  const onToolChange = (next: Tool) => {
    if (next !== tool) setDraft(null)
    setTool(next)
  }
  const onOpenFind = (findId: string) => {
    setDraft(null)
    setOpenFindId(findId)
  }
  const onEdit = (edit: EditorEdit) => {
    if (edit.type === 'place-find') {
      setOpenFindId(null)
      setDraft(edit.at)
    }
    if (edit.type === 'open-find') onOpenFind(edit.findId)
  }
  const onCancelDraft = () => setDraft(null)
  const onCloseFind = () => setOpenFindId(null)
  return { tool, onToolChange, onEdit, draft, onCancelDraft, openFindId, onOpenFind, onCloseFind }
}
