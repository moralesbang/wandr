import type { GeoJSONSourceSpecification } from 'maplibre-gl'
import type { LngLat } from './map.types'

export const line = (points: readonly LngLat[]): GeoJSONSourceSpecification['data'] => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'LineString', coordinates: points.map(({ lng, lat }) => [lng, lat]) },
})
