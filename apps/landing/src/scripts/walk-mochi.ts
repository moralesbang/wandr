import { type Find, pickFinds } from './pick-finds'
import { spriteFrame } from './sprite-frame'

const FRAMES = 72
const STILL_FRAME = 10
const FRAME_RATE = 24
const WALK_SPEED = 0.85
const STRIDE_PER_HEIGHT = 28 / 630
const SPRITE_TIMEOUT_MS = 3000

type Parts = {
  stage: HTMLElement
  cat: HTMLElement
  sprite: HTMLElement
  trail: HTMLElement
  finds: HTMLElement
  status: HTMLElement
}

function findParts(stage: HTMLElement | null): Parts | null {
  if (!stage) return null
  const cat = stage.querySelector<HTMLElement>('[data-mochi]')
  const sprite = stage.querySelector<HTMLElement>('[data-mochi-sprite]')
  const trail = stage.querySelector<HTMLElement>('[data-mochi-trail]')
  const finds = stage.querySelector<HTMLElement>('[data-mochi-finds]')
  const status = stage.querySelector<HTMLElement>('[data-mochi-status]')
  if (!cat || !sprite || !trail || !finds || !status) return null
  return { stage, cat, sprite, trail, finds, status }
}

function findMarks(find: Find): HTMLElement[] {
  const label = document.createElement('span')
  label.className = 'find-label'
  label.style.left = `${find.x - 8}px`
  const text = document.createElement('span')
  text.className = 'reveal'
  text.textContent = find.label
  label.append(text)
  const pin = document.createElement('span')
  pin.className = 'find-pin reveal'
  pin.style.left = `${find.x - 4}px`
  return [label, pin]
}

export function walkMochi(stage: HTMLElement | null, reduceMotion: boolean): void {
  const parts = findParts(stage)
  if (!parts) return
  const { cat, sprite, trail, status } = parts

  let width = 0
  let catWidth = 0
  let catHeight = 0
  let x = 0
  let placed = false
  let frameClock = 0
  let pause = 0
  let shown = 0
  let finds: Find[] = []
  let ready = false
  let lastTime = 0

  const announce = (label: string) => {
    status.textContent = label ? `Found ${label}` : 'Sniffing around'
  }

  const showFinds = (list: Find[]) => {
    parts.finds.replaceChildren(...list.flatMap(findMarks))
  }

  const paint = (frame: number) => {
    const ratio = window.devicePixelRatio || 1
    cat.style.transform = `translate3d(${Math.round(x * ratio) / ratio}px, 0, 0)`
    sprite.style.backgroundPosition = spriteFrame(frame, catWidth, catHeight)
    trail.style.width = `${Math.max(0, Math.round(x + catWidth * 0.2))}px`
  }

  const start = (from: number) => {
    x = from
    placed = true
    frameClock = 0
    pause = 0
    shown = 0
    finds = pickFinds(from + catWidth + 40, width - 48)
    showFinds([])
    announce('')
    paint(0)
  }

  const standStill = () => {
    x = Math.round(width * 0.7 - catWidth / 2)
    placed = true
    finds = pickFinds(0, x - 10)
    shown = finds.length
    showFinds(finds)
    announce(finds.at(-1)?.label ?? '')
    paint(STILL_FRAME)
  }

  const measure = () => {
    const nextWidth = parts.stage.clientWidth
    const nextCatWidth = cat.offsetWidth
    const nextCatHeight = cat.offsetHeight
    if (!nextWidth) return
    const resized = nextWidth !== width
    const catResized = nextCatWidth !== catWidth || nextCatHeight !== catHeight
    if (!resized && !catResized) return
    width = nextWidth
    catWidth = nextCatWidth
    catHeight = nextCatHeight
    if (reduceMotion) standStill()
    else if (!placed) start(Math.round(width * 0.1))
  }

  const step = (time: number) => {
    requestAnimationFrame(step)
    const elapsed = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0
    lastTime = time
    if (!width) measure()
    if (!width || !ready) return
    if (pause > 0) {
      pause -= elapsed
      if (pause <= 0) start(-catWidth - 8)
      return
    }
    const frames = elapsed * FRAME_RATE * WALK_SPEED
    frameClock += frames
    x += frames * catHeight * STRIDE_PER_HEIGHT
    paint(Math.floor(frameClock) % FRAMES)
    const next = finds[shown]
    if (next && x > next.x + 6) {
      shown += 1
      parts.finds.append(...findMarks(next))
      announce(next.label)
    }
    if (x > width + 8) pause = 1.5 + Math.random() * 3
  }

  const markReady = () => {
    ready = true
  }
  const image = new Image()
  image.addEventListener('load', markReady)
  image.addEventListener('error', markReady)
  image.src = sprite.dataset.src ?? ''
  setTimeout(markReady, SPRITE_TIMEOUT_MS)

  window.addEventListener('resize', measure)
  measure()
  if (!reduceMotion) requestAnimationFrame(step)
}
