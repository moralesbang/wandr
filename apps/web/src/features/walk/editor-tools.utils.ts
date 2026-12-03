import type { EscapePress } from './editor-tools.types'

// Why: DEC-WEB-050
export const returnsToView = ({ key, defaultPrevented, inFieldOrDialog }: EscapePress) =>
  key === 'Escape' && !defaultPrevented && !inFieldOrDialog
