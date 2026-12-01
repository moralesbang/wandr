import type { HistoryState } from '@tanstack/react-router'

export const newWalkFields = ['title', 'date'] as const

// Why: SPEC-walk-screen D6
export const addFindState = { tool: 'add-find' } as HistoryState
