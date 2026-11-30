import { useSyncExternalStore } from 'react'
import { type MapTokens, mapTokenNames } from '@/lib/map-style'

const DARK = '(prefers-color-scheme: dark)'

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(DARK)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

// Why: DEC-WEB-008
const readings = new Map<boolean, MapTokens>()

const read = (): MapTokens => {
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

export const useMapTokens = (): MapTokens => useSyncExternalStore(subscribe, read)
