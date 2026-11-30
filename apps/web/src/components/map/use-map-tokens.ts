import { useSyncExternalStore } from 'react'
import type { MapTokens } from '@/lib/map-style.types'
import { readMapTokens, subscribeToColorScheme } from './map-tokens.effects'

export const useMapTokens = (): MapTokens =>
  useSyncExternalStore(subscribeToColorScheme, readMapTokens)
