import { useLocation } from '@tanstack/react-router'
import { useState } from 'react'
import type { Tool } from './gesture.types'
import { toolOf } from './tools.utils'
import { ignoreEdit } from './use-walk-editor.utils'

export const useWalkEditor = () => {
  const asked = useLocation({ select: (location) => toolOf(location.state) })
  const [tool, onToolChange] = useState<Tool>(asked ?? 'view')
  return { tool, onToolChange, onEdit: ignoreEdit }
}
