import { NewWalk, type WalkChanges } from '@wandr/contract'
import type { DetailField, DetailValues } from './walk-details.types'

// Why: SPEC-walk-screen D4
export const changesOf = (
  values: DetailValues,
  saved: DetailValues,
  names: readonly DetailField[],
): WalkChanges => {
  const changes: WalkChanges = {}
  for (const name of names) {
    const parsed = NewWalk.shape[name].safeParse(values[name])
    if (parsed.success && parsed.data !== saved[name]) changes[name] = parsed.data
  }
  return changes
}

// Why: SPEC-walk-screen D4
export const issueOf = (name: DetailField, value: string) => {
  const parsed = NewWalk.shape[name].safeParse(value)
  return parsed.success ? undefined : { message: parsed.error.issues[0]?.message }
}
