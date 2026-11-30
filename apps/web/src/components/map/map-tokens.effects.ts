import { mapTokenNames } from '@/lib/map-style.constants'
import type { MapTokens } from '@/lib/map-style.types'
import { DARK } from './map-tokens.constants'

export const subscribeToColorScheme = (onChange: () => void) => {
  const query = window.matchMedia(DARK)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// One reading per colour scheme, so the snapshot stays the same object until the scheme changes.
const readings = new Map<boolean, MapTokens>()

export const readMapTokens = (): MapTokens => {
  const dark = window.matchMedia(DARK).matches
  const cached = readings.get(dark)
  if (cached) return cached
  const style = getComputedStyle(document.documentElement)
  const tokens = Object.fromEntries(
    mapTokenNames.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]),
  ) as MapTokens
  readings.set(dark, tokens)
  return tokens
}
