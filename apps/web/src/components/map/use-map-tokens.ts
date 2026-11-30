import { useSyncExternalStore } from 'react'
import type { MapTokens } from '@/lib/map-style.types'
import { readMapTokens, subscribeToColorScheme } from './map-tokens.effects'

/** The map's colours from the Design System's tokens, read again when light or dark mode changes. */
export const useMapTokens = (): MapTokens =>
  useSyncExternalStore(subscribeToColorScheme, readMapTokens)
