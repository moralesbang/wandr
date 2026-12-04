import type { Bounds } from '@wandr/contract'

export type Opening = { kind: 'fit'; bounds: Bounds } | { kind: 'ask' }
