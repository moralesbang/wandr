import { isMotionPaused, onMotionChange, toggleMotion } from './motion'

export const initMotionToggle = (): void => {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]')

  const sync = (paused: boolean) => {
    for (const button of buttons) {
      const label = paused ? button.dataset.labelPlay : button.dataset.labelPause
      if (label) button.setAttribute('aria-label', label)
      button.setAttribute('aria-pressed', String(paused))
    }
  }

  sync(isMotionPaused())
  onMotionChange(sync)

  for (const button of buttons) button.addEventListener('click', toggleMotion)
}
