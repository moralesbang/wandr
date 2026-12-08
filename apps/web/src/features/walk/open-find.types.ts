import type { Find } from '@wandr/contract'

export type OpenFindProps = {
  walkId: string
  find: Pick<Find, 'id' | 'note' | 'photoId'> & { title: string }
  draftNote?: string
  onClose: () => void
}
