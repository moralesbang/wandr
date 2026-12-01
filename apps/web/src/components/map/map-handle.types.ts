import type { ReactNode } from 'react'
import type { LngLat, MarkerPress } from './map.types'

export type MapHandleProps = {
  at: LngLat
  label: string
  press: MarkerPress
  layer: number
  pressed?: boolean
  tabbable?: boolean
  children: ReactNode
}
