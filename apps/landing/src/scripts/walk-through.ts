import { isMotionPaused, onMotionChange } from './motion'

export type WalkStep = 1 | 2 | 3

export type WalkScene = {
  step: WalkStep
  route: number
  points: number
  finds: number
}

export type WalkMode = 'auto' | 'play' | 'pause'

export const stepDurations = [4200, 5200, 6400] as const
export const restDuration = 1800
export const loopDuration = stepDurations[0] + stepDurations[1] + stepDurations[2] + restDuration

const routeStart = 0.08
const routeEnd = 0.88
const firstFindAt = 0.4

const routeVertices = [
  [40, 240],
  [120, 240],
  [120, 170],
  [200, 170],
  [200, 100],
  [280, 100],
  [280, 30],
  [352, 30],
] as const

const findPositions = [
  [200, 132],
  [316, 30],
] as const

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

const distance = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0))

export const cumulativeFractions = (vertices: readonly (readonly number[])[]): number[] => {
  const lengths = vertices.slice(1).map((vertex, index) => distance(vertices[index] ?? [], vertex))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  let travelled = 0
  return [0, ...lengths.map((length) => (travelled += length) / total)]
}

const routeFractions = cumulativeFractions(routeVertices)

const fractionAlongRoute = (position: readonly number[]): number => {
  const total = routeVertices
    .slice(1)
    .reduce((sum, vertex, index) => sum + distance(routeVertices[index] ?? [], vertex), 0)
  for (let index = 1; index < routeVertices.length; index += 1) {
    const from = routeVertices[index - 1] ?? []
    const to = routeVertices[index] ?? []
    const segment = distance(from, to)
    const toPosition = distance(from, position)
    const rest = distance(position, to)
    if (Math.abs(toPosition + rest - segment) < 0.001) {
      return ((routeFractions[index - 1] ?? 0) * total + toPosition) / total
    }
  }
  return 1
}

const findFractions = findPositions.map(fractionAlongRoute)

export const walkSceneAt = (elapsed: number): WalkScene => {
  const wrapped = ((elapsed % loopDuration) + loopDuration) % loopDuration
  const [first, second, third] = stepDurations
  if (wrapped < first) return { step: 1, route: 0, points: 0, finds: 0 }
  if (wrapped < first + second) {
    const progress = (wrapped - first) / second
    return { step: 2, route: 0, points: 0, finds: progress >= firstFindAt ? 1 : 0 }
  }
  const progress = clamp((wrapped - first - second) / third, 0, 1)
  const route = clamp((progress - routeStart) / (routeEnd - routeStart), 0, 1)
  return sceneForRoute(route)
}

const sceneForRoute = (route: number): WalkScene => ({
  step: 3,
  route,
  points: route <= 0 ? 0 : routeFractions.filter((fraction) => fraction <= route).length,
  finds: 1 + findFractions.filter((fraction) => route >= fraction).length,
})

export const completeScene: WalkScene = sceneForRoute(1)

export const isWalkPaused = (mode: WalkMode, globalPaused: boolean): boolean =>
  mode === 'pause' || (mode === 'auto' && globalPaused)

export const nextModeOnToggle = (mode: WalkMode, globalPaused: boolean): WalkMode =>
  isWalkPaused(mode, globalPaused) ? 'play' : 'pause'

const findsTemplate = (counter: HTMLElement, count: number): string => {
  const template = count === 1 ? counter.dataset.templateOne : counter.dataset.templateOther
  return (template ?? '{count}').replace('{count}', String(count))
}

export const initWalkThrough = (root: HTMLElement): void => {
  const counter = root.querySelector<HTMLElement>('[data-walk-map-count]')
  const lineLayers = root.querySelectorAll<SVGPathElement>('[data-walk-map-route]')
  const points = [...root.querySelectorAll<SVGGElement>('[data-walk-map-point]')]
  const finds = [...root.querySelectorAll<SVGGElement>('[data-walk-map-find]')]
  const items = [...root.querySelectorAll<HTMLElement>('[data-walk-item]')]
  const steps = [...document.querySelectorAll<HTMLElement>('[data-walk-step]')]
  const toggle = root.querySelector<HTMLButtonElement>('[data-walk-toggle]')
  const replay = root.querySelector<HTMLButtonElement>('[data-walk-replay]')

  let mode: WalkMode = 'auto'
  let globalPaused = isMotionPaused()
  let inView = false
  let elapsed = 0
  let last = 0
  let frame = 0
  let applied: WalkScene | undefined

  const render = (scene: WalkScene) => {
    root.dataset.step = String(scene.step)
    for (const layer of lineLayers) {
      layer.style.strokeDasharray = '1'
      layer.style.strokeDashoffset = String(1 - scene.route)
    }
    points.forEach((point, index) => {
      point.dataset.visible = String(index < scene.points)
    })
    finds.forEach((find, index) => {
      find.dataset.landed = String(index < scene.finds)
    })
    items.forEach((item, index) => {
      item.dataset.shown = String(index < scene.finds)
    })
    steps.forEach((step, index) => {
      if (index + 1 === scene.step) step.setAttribute('aria-current', 'step')
      else step.removeAttribute('aria-current')
    })
    if (counter && applied?.finds !== scene.finds) {
      counter.dataset.count = String(scene.finds)
      counter.textContent = findsTemplate(counter, scene.finds)
    }
    applied = scene
  }

  const syncButtons = () => {
    if (!toggle) return
    const paused = isWalkPaused(mode, globalPaused)
    const label = paused ? toggle.dataset.labelPlay : toggle.dataset.labelPause
    if (label) toggle.setAttribute('aria-label', label)
    toggle.setAttribute('aria-pressed', String(paused))
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  const tick = (now: number) => {
    elapsed += now - last
    last = now
    render(walkSceneAt(elapsed))
    frame = requestAnimationFrame(tick)
  }

  const update = () => {
    syncButtons()
    stop()
    if (isWalkPaused(mode, globalPaused)) {
      render(completeScene)
      return
    }
    if (!inView) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  toggle?.addEventListener('click', () => {
    mode = nextModeOnToggle(mode, globalPaused)
    update()
  })

  replay?.addEventListener('click', () => {
    mode = 'play'
    elapsed = 0
    render(walkSceneAt(0))
    update()
  })

  onMotionChange((paused) => {
    globalPaused = paused
    mode = 'auto'
    update()
  })

  new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting)
      update()
    },
    { threshold: 0.35 },
  ).observe(root)

  update()
}
