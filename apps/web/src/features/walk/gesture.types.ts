export type Tool = 'view' | 'add-find' | 'route'

/** What a press starts on. A midpoint handle sits between `afterPointId` and the next point. */
export type GestureTarget =
  | { kind: 'map' }
  | { kind: 'find'; findId: string }
  | { kind: 'point'; pointId: string }
  | { kind: 'handle'; afterPointId: string }

/** `delete-key` is Delete or Backspace pressed with the target focused. */
export type Gesture = 'tap' | 'drag' | 'delete-key'

export type EditorAction =
  | { type: 'none' }
  | { type: 'pan' }
  | { type: 'open-find'; findId: string }
  | { type: 'place-find' }
  | { type: 'move-find'; findId: string }
  | { type: 'append-point' }
  | { type: 'select-point'; pointId: string }
  | { type: 'move-point'; pointId: string }
  | { type: 'insert-point'; afterPointId: string }
  | { type: 'delete-point'; pointId: string }
