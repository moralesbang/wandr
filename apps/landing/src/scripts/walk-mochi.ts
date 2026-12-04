import { isMotionPaused, onMotionChange } from './motion'
import { type Find, pickFinds } from './pick-finds'
import { spriteFrame } from './sprite-frame'

const FRAMES = 72
const STILL_FRAME = 10
const FRAME_RATE = 24
const WALK_SPEED = 0.85
const STRIDE_PER_HEIGHT = 28 / 630
const REST_POSITION = 0.52
const START_POSITION = 0.1
const ANNOUNCE_LIMIT = 3

type Parts = {
  strip: HTMLElement
  cat: HTMLElement
  sprite: HTMLElement
  trail: HTMLElement
  slots: HTMLElement[]
  status: HTMLElement
}

const parseLabels = (raw: string | undefined): string[] => {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function findParts(root: HTMLElement): Parts | null {
  const strip = root.querySelector<HTMLElement>('[data-mochi-strip]')
  const cat = root.querySelector<HTMLElement>('[data-mochi]')
  const sprite = root.querySelector<HTMLElement>('[data-mochi-sprite]')
  const trail = root.querySelector<HTMLElement>('[data-mochi-trail]')
  const status = root.querySelector<HTMLElement>('[data-mochi-status]')
  const slots = [...root.querySelectorAll<HTMLElement>('[data-mochi-find]')]
  if (!strip || !cat || !sprite || !trail || !status || slots.length === 0) return null
  return { strip, cat, sprite, trail, slots, status }
}

export function walkMochi(root: HTMLElement | null): void {
  const parts = root ? findParts(root) : null
  if (!root || !parts) return
  const { strip, cat, sprite, trail, slots, status } = parts
  const labels = parseLabels(strip.dataset.labels)
  const foundTemplate = strip.dataset.foundTemplate ?? '{label}'
  const toggle = document.querySelector<HTMLButtonElement>('[data-mochi-toggle]')

  let width = 0
  let catWidth = 0
  let catHeight = 0
  let x = 0
  let walking = false
  let inView = false
  let globalPaused = isMotionPaused()
  let localOn = toggle ? toggle.getAttribute('aria-pressed') !== 'false' : true
  let frameId = 0
  let lastTime = 0
  let frameClock = 0
  let pause = 0
  let shown = 0
  let finds: Find[] = []
  let announcements = ANNOUNCE_LIMIT

  const setStatus = (label: string) => {
    status.textContent = label ? foundTemplate.replace('{label}', label) : ''
  }

  const announce = (label: string) => {
    if (announcements <= 0) status.setAttribute('aria-live', 'off')
    announcements -= 1
    setStatus(label)
  }

  const showFinds = (count: number) => {
    slots.forEach((slot, index) => {
      const find = finds[index]
      const visible = find !== undefined && index < count
      slot.hidden = !visible
      if (!visible) return
      slot.style.left = `${find.x}px`
      const text = slot.querySelector('[data-mochi-find-label]')
      if (text) text.textContent = find.label
    })
  }

  const pickWalk = (from: number, to: number) => {
    finds = pickFinds(from, to, labels).slice(0, slots.length)
  }

  const paint = (frame: number) => {
    const ratio = window.devicePixelRatio || 1
    cat.style.transform = `translate3d(${Math.round(x * ratio) / ratio}px, 0, 0)`
    sprite.style.backgroundPosition = spriteFrame(frame, catWidth, catHeight)
    trail.style.width = `${Math.max(0, Math.round(x + catWidth * 0.2))}px`
  }

  const start = (from: number) => {
    x = from
    frameClock = 0
    pause = 0
    shown = 0
    pickWalk(from + catWidth + 40, width - 48)
    showFinds(0)
    setStatus('')
    paint(0)
  }

  const standStill = () => {
    walking = false
    status.setAttribute('aria-live', 'off')
    x = Math.round(width * REST_POSITION)
    pickWalk(0, x - 10)
    shown = finds.length
    showFinds(shown)
    setStatus(finds.at(-1)?.label ?? '')
    paint(STILL_FRAME)
  }

  const step = (time: number) => {
    frameId = requestAnimationFrame(step)
    const elapsed = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0
    lastTime = time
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
      showFinds(shown)
      announce(next.label)
    }
    if (x > width + 8) pause = 1.5 + Math.random() * 3
  }

  const stopLoop = () => {
    cancelAnimationFrame(frameId)
    frameId = 0
    lastTime = 0
  }

  const sync = () => {
    const wantsMotion = !globalPaused && localOn
    if (!wantsMotion && walking) standStill()
    if (wantsMotion && !walking && inView && width) {
      walking = true
      if (announcements > 0) status.setAttribute('aria-live', 'polite')
      start(Math.round(width * START_POSITION))
    }
    const shouldRun = walking && inView
    if (shouldRun && !frameId) frameId = requestAnimationFrame(step)
    if (!shouldRun && frameId) stopLoop()
  }

  const measure = () => {
    const nextWidth = strip.clientWidth
    if (!nextWidth) return
    const changed =
      nextWidth !== width || cat.offsetWidth !== catWidth || cat.offsetHeight !== catHeight
    if (!changed) return
    width = nextWidth
    catWidth = cat.offsetWidth
    catHeight = cat.offsetHeight
    if (walking) paint(Math.floor(frameClock) % FRAMES)
    else standStill()
    sync()
  }

  new IntersectionObserver((entries) => {
    inView = entries.some((entry) => entry.isIntersecting)
    sync()
  }).observe(strip)

  onMotionChange((paused) => {
    globalPaused = paused
    sync()
  })

  toggle?.addEventListener('click', () => {
    localOn = toggle.getAttribute('aria-pressed') === 'false'
    toggle.setAttribute('aria-pressed', String(localOn))
    sync()
  })

  window.addEventListener('resize', measure)
  measure()
}
