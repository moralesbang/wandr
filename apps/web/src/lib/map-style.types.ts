import type { mapTokenNames } from './map-style.constants'

export type MapTokens = Record<(typeof mapTokenNames)[number], string>
