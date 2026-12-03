import type { EscapePress } from './editor-tools.types'

export const returnsToView = ({ key, defaultPrevented, inFieldOrDialog }: EscapePress) =>
  key === 'Escape' && !defaultPrevented && !inFieldOrDialog
