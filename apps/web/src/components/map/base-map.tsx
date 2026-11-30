import 'maplibre-gl/dist/maplibre-gl.css'
import { setWorkerUrl } from 'maplibre-gl'
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw'
import { useMemo } from 'react'
import { Map, type MapProps } from 'react-map-gl/maplibre'
import { buildMapStyle } from '@/lib/map-style'
import { TAP_TOLERANCE_PX } from './tap'
import { useMapTokens } from './use-map-tokens'

// Why: DEC-WEB-004
setWorkerUrl(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))

export type BaseMapProps = Omit<MapProps, 'mapStyle' | 'clickTolerance'>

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
