export type Find = { x: number; label: string }

const MIN_SPAN = 40
const SPAN_PER_FIND = 240
const MAX_FINDS = 3
const LABEL_CHAR_WIDTH = 8
const LABEL_PADDING = 16
const LABEL_GAP = 4

export const labelReach = (label: string): number => label.length * LABEL_CHAR_WIDTH + LABEL_PADDING

export function pickFinds(
  from: number,
  to: number,
  labels: readonly string[],
  random: () => number = Math.random,
): Find[] {
  const span = to - from
  if (span < MIN_SPAN) return []
  const pool = labels.filter((label) => labelReach(label) <= to)
  const count = Math.max(1, Math.min(MAX_FINDS, Math.floor(span / SPAN_PER_FIND), pool.length))
  const segment = span / count
  const finds: Find[] = []
  for (let i = 0; i < count; i++) {
    const [label] = pool.splice(Math.floor(random() * pool.length), 1)
    if (label === undefined) break
    const x = Math.round(from + segment * (i + 0.25 + random() * 0.5))
    finds.push({ x: Math.min(to, Math.max(x, labelReach(label))), label })
  }
  const sorted = finds.toSorted((a, b) => a.x - b.x)
  const spaced: Find[] = []
  for (const find of sorted) {
    const previous = spaced.at(-1)
    const x = previous ? Math.max(find.x, previous.x + labelReach(find.label) + LABEL_GAP) : find.x
    if (x <= to) spaced.push({ ...find, x })
  }
  return spaced
}
