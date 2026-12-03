import type { Walk } from '@wandr/contract'

export type DeleteWalkConfirmProps = { walk: Pick<Walk, 'id' | 'title'> }
