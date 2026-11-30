import { TAP_TOLERANCE_PX } from './tap.constants'

export const isTap = (dx: number, dy: number): boolean => Math.hypot(dx, dy) <= TAP_TOLERANCE_PX
