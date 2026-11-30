import { tools } from './editor-tools.constants'
import type { Tool } from './gesture.types'

export const isTool = (value: string): value is Tool => tools.some(({ tool }) => tool === value)
