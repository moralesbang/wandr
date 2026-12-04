import type { Bounds, WalkSummary } from '@wandr/contract'
import type { MapProps } from 'react-map-gl/maplibre'
import type { Opening } from './walk-opening.types'

export const openingOf = (walkId: string, walks: readonly WalkSummary[]): Opening => {
  const own = walks.find(({ id }) => id === walkId)?.bounds
  const latest = walks.find((walk) => walk.id !== walkId && walk.bounds)?.bounds
  const bounds = own ?? latest
  return bounds ? { kind: 'fit', bounds } : { kind: 'ask' }
}

export const fittedTo = ({ south, west, north, east }: Bounds): MapProps['initialViewState'] => ({
  bounds: [
    [west, south],
    [east, north],
  ],
  fitBoundsOptions: { padding: 48, maxZoom: 16 },
})
