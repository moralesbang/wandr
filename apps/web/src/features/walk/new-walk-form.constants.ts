import type { HistoryState } from '@tanstack/react-router'

export const newWalkFields = ['title', 'date'] as const

// Why: DEC-WEB-046
export const addFindState = { tool: 'add-find' } as HistoryState
