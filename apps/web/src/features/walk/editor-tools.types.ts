import type { Tool } from './gesture.types'

export type EditorToolsProps = {
  tool: Tool
  onChange: (tool: Tool) => void
}

export type EscapePress = {
  key: string
  defaultPrevented: boolean
  inFieldOrDialog: boolean
}
