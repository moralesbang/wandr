import { isMotionPaused, onMotionChange } from './motion'

const wideQuery = '(min-width: 48em)'

export const initHeroFilm = (): void => {
  const video = document.querySelector<HTMLVideoElement>('[data-hero-film]')
  if (!video) return

  let attached = false
  let visible = true

  const attach = () => {
    if (attached) return
    attached = true
    const wide = window.matchMedia(wideQuery).matches
    const base = wide ? video.dataset.wide : video.dataset.tall
    if (!base) return
    const formats = [
      ['webm', 'video/webm'],
      ['mp4', 'video/mp4'],
    ] as const
    for (const [extension, type] of formats) {
      const source = document.createElement('source')
      source.src = `${base}.${extension}`
      source.type = type
      video.append(source)
    }
    video.addEventListener('canplay', () => video.setAttribute('data-ready', ''), { once: true })
    video.load()
  }

  const sync = () => {
    if (isMotionPaused() || !visible) {
      video.pause()
      return
    }
    attach()
    video.play().catch(() => undefined)
  }

  new IntersectionObserver(([entry]) => {
    if (!entry) return
    visible = entry.isIntersecting
    sync()
  }).observe(video)

  onMotionChange(sync)
  sync()
}
