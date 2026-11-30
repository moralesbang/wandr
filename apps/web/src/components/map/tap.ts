// Why: DEC-WEB-007
export const TAP_TOLERANCE_PX = 8

export const isTap = (dx: number, dy: number): boolean => Math.hypot(dx, dy) <= TAP_TOLERANCE_PX
