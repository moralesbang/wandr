import { useEffect } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import type { FlyToProps } from './fly-to.types'

export const FlyTo = ({ at, zoom }: FlyToProps) => {
  const { current: map } = useMap()
  useEffect(() => {
    if (map && at) map.flyTo({ center: [at.lng, at.lat], zoom })
  }, [map, at, zoom])
  return null
}
