import type { Walk } from '@wandr/contract'
import type { MapFind } from './editor.types'

export type WalkMapProps = {
  finds: readonly MapFind[]
  route: Walk['route']
}
