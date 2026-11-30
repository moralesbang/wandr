import 'maplibre-gl/dist/maplibre-gl.css'
import './base-map.effects'
import { useMemo } from 'react'
import { Map } from 'react-map-gl/maplibre'
import { buildMapStyle } from '@/lib/map-style.utils'
import type { BaseMapProps } from './base-map.types'
import { TAP_TOLERANCE_PX } from './tap.constants'
import { useMapTokens } from './use-map-tokens'

/** Wandr's map: our own style from the tokens, following light and dark mode without losing the view. */
export const BaseMap = ({ children, ...props }: BaseMapProps) => {
  const tokens = useMapTokens()
  const mapStyle = useMemo(() => buildMapStyle(tokens), [tokens])
  return (
    <Map
      mapStyle={mapStyle}
      clickTolerance={TAP_TOLERANCE_PX}
      dragRotate={false}
      pitchWithRotate={false}
      touchPitch={false}
      {...props}
    >
      {children}
    </Map>
  )
}
