import { MapPinPlus, Move, Route } from 'lucide-react'
import type { ToolEntry } from './tools.types'

export const tools: ToolEntry[] = [
  { tool: 'view', name: 'View', icon: Move },
  { tool: 'add-find', name: 'Add find', icon: MapPinPlus },
  { tool: 'route', name: 'Route', icon: Route },
]
