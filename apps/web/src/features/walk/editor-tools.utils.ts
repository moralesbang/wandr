import type { EscapePress } from './editor-tools.types'

// Why: SPEC-walk-screen D6
export const returnsToView = ({ key, defaultPrevented, inFieldOrDialog }: EscapePress) =>
  key === 'Escape' && !defaultPrevented && !inFieldOrDialog
