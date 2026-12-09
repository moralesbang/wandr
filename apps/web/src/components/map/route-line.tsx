import { Layer, Source } from 'react-map-gl/maplibre'
import { useMapTokens } from './use-map-tokens'
import type { RouteLineProps } from './route-line.types'
import { line } from './route-line.utils'

export const RouteLine = ({ points }: RouteLineProps) => {
  const tokens = useMapTokens()
  return (
    <>
      <Source id="route" type="geojson" data={line(points)}>
        <Layer
          id="route-casing"
          type="line"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{ 'line-color': tokens['route-casing'], 'line-width': 7 }}
        />
        <Layer
          id="route"
          type="line"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{ 'line-color': tokens.route, 'line-width': 4 }}
        />
      </Source>
    </>
  )
}
