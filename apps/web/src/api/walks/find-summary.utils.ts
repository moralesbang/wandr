import type { Walk } from '@wandr/contract'
import { lineBreak } from './find-summary.constants'

const hasText = (note: string | null): note is string => note !== null && note.trim() !== ''

export const findTitleOf = (note: string | null) =>
  hasText(note)
    ? (note.split(lineBreak).find((line) => line.trim() !== '') ?? 'Photo').trim()
    : 'Photo'

export const findContentsOf = (note: string | null, photoId: string | null) => {
  if (!hasText(note)) return 'Photo'
  return photoId === null ? 'Note' : 'Note and photo'
}

// Why: DL-008
export const withFindSummaries = (walk: Walk) => ({
  ...walk,
  finds: walk.finds.map((find) => ({
    ...find,
    title: findTitleOf(find.note),
    contents: findContentsOf(find.note, find.photoId),
  })),
})
