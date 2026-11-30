import type { ReactNode } from 'react'
import { Marker } from 'react-map-gl/maplibre'
import { cn } from '@/lib/utils'
import { type LngLat, type MarkerPress, useMarkerPress } from './use-marker-press'

export type MapHandleProps = {
  at: LngLat
  label: string
  press: MarkerPress
  layer: number
  pressed?: boolean
  children: ReactNode
}

// Why: WEB-008, DEC-WEB-005
export const MapHandle = ({ at, label, press, layer, pressed, children }: MapHandleProps) => {
  const ref = useMarkerPress<HTMLButtonElement>(press)
  return (
    <Marker longitude={at.lng} latitude={at.lat} style={{ zIndex: layer }}>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        onKeyDown={(event) => {
          if (event.key !== 'Delete' && event.key !== 'Backspace') return
          if (press.onDeleteKey?.()) event.preventDefault()
        }}
        className={cn(
          'flex size-touch items-center justify-center rounded-full',
          press.edits ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer',
        )}
      >
        {children}
      </button>
    </Marker>
  )
}
