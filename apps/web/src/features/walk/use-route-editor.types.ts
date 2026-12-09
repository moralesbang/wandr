import type { RoutePoint } from '@wandr/sharing'

export type RouteEditorOptions = {
  route: readonly RoutePoint[]
  newId?: () => string
  onCommit?: (route: RoutePoint[]) => void
}
