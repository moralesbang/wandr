import { Layer, Source } from 'react-map-gl/maplibre'
import { useMapTokens } from './use-map-tokens'
import type { RouteLineProps } from './route-line.types'
import { line } from './route-line.utils'

/** The route as map layers, under every marker (web WEB-008). */
export const RouteLine = ({ points, stretch = [] }: RouteLineProps) => {
  const tokens = useMapTokens()
  return (
    <>
      <Source id="stretch" type="geojson" data={line(stretch)}>
        <Layer
          id="stretch-band"
          type="line"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{ 'line-color': tokens['link-band'], 'line-width': 18 }}
        />
      </Source>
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
