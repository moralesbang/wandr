import { useEffect } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { EditorToolsProps } from './editor-tools.types'
import { isTool } from './editor-tools.utils'
import { tools } from './editor-tools.constants'

/** The map's tools: one active at a time, until another is picked; Escape returns to View. */
export const EditorTools = ({ tool, onChange }: EditorToolsProps) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onChange('view')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onChange])

  return (
    <ToggleGroup
      type="single"
      aria-label="Map tool"
      value={tool}
      onValueChange={(value) => {
        if (isTool(value)) onChange(value)
      }}
    >
      {tools.map(({ tool: value, name }) => (
        <ToggleGroupItem key={value} value={value}>
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
