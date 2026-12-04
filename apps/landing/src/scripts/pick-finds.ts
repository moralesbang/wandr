export type Find = { x: number; label: string }

export const FIND_LABELS = [
  'a sunny step',
  'a bird on a wire',
  'a flower pot',
  'an open window',
  'a cardboard box',
  'a warm doorstep',
  'a quiet bench',
  'a butterfly',
  'tall grass',
  'a puddle',
  'another cat',
  'a fig tree',
]

const FIRST_FIND_MIN_X = 150
const MIN_SPAN = 40
const SPAN_PER_FIND = 360
const MAX_FINDS = 3

export function pickFinds(from: number, to: number, random: () => number = Math.random): Find[] {
  const start = Math.max(from, FIRST_FIND_MIN_X)
  const span = to - start
  if (span < MIN_SPAN) return []
  const labels = [...FIND_LABELS]
  const count = Math.max(1, Math.min(MAX_FINDS, Math.floor(span / SPAN_PER_FIND)))
  const segment = span / count
  const finds: Find[] = []
  for (let i = 0; i < count; i++) {
    const x = Math.round(start + segment * (i + 0.25 + random() * 0.5))
    const [label = ''] = labels.splice(Math.floor(random() * labels.length), 1)
    finds.push({ x, label })
  }
  return finds
}
