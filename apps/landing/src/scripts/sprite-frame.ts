const COLUMNS = 10

export function spriteFrame(frame: number, width: number, height: number): string {
  const column = frame % COLUMNS
  const row = Math.floor(frame / COLUMNS)
  return `${-column * width}px ${-row * height}px`
}
