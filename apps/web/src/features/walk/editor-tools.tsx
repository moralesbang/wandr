import { useEffect } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { FIELD_OR_DIALOG } from './editor-tools.constants'
import type { EditorToolsProps } from './editor-tools.types'
import { returnsToView } from './editor-tools.utils'
import { tools } from './tools.constants'
import { isTool } from './tools.utils'

export const EditorTools = ({ tool, onChange, routeDisabled = false }: EditorToolsProps) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const inFieldOrDialog =
        event.target instanceof Element && event.target.closest(FIELD_OR_DIALOG) !== null
      if (
        returnsToView({ key: event.key, defaultPrevented: event.defaultPrevented, inFieldOrDialog })
      ) {
        onChange('view')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onChange])

  return (
    <ToggleGroup
      type="single"
      aria-label="Map tools"
      value={tool}
      onValueChange={(value) => {
        if (isTool(value)) onChange(value)
      }}
    >
      {tools.map(({ tool: value, name, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          disabled={value === 'route' && routeDisabled}
          className="h-auto flex-col gap-0.5 py-1 md:flex-row md:gap-2"
        >
          <Icon aria-hidden />
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
