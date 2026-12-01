import type { Tool } from './gesture.types'
import { tools } from './tools.constants'

export const isTool = (value: string): value is Tool => tools.some(({ tool }) => tool === value)

// Why: SPEC-walk-screen D6
export const toolOf = (state: unknown): Tool | undefined =>
  typeof state === 'object' &&
  state !== null &&
  'tool' in state &&
  typeof state.tool === 'string' &&
  isTool(state.tool)
    ? state.tool
    : undefined
