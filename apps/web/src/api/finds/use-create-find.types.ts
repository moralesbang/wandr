import type { NewFind, NewPhotoFind } from '@wandr/contract'

export type CreateFindInput =
  | { kind: 'note'; find: NewFind }
  | { kind: 'photo'; find: NewPhotoFind }
