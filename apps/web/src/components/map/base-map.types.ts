import type { MapProps } from 'react-map-gl/maplibre'

export type BaseMapProps = Omit<MapProps, 'mapStyle' | 'clickTolerance'>
