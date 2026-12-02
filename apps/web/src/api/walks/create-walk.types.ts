import type { Walk } from '@wandr/contract'

export type CreateWalkOptions = { onSuccess?: (walk: Walk) => void; onSettled?: () => void }
