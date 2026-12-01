import type { Walk } from '@wandr/contract'
import type { detailFields } from './walk-details.constants'

export type WalkDetailsProps = { walk: Pick<Walk, 'id' | 'title' | 'date'> }

export type DetailField = (typeof detailFields)[number]['name']

export type DetailValues = Record<DetailField, string>
