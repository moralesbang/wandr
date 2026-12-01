import { Marker } from 'react-map-gl/maplibre'
import { cn } from '@/lib/utils'
import { useMarkerPress } from './use-marker-press'
import type { MapHandleProps } from './map-handle.types'

// Why: WEB-008, DEC-WEB-005
export const MapHandle = ({
  at,
  label,
  press,
  layer,
  pressed,
  tabbable = true,
  children,
}: MapHandleProps) => {
  const ref = useMarkerPress<HTMLButtonElement>(press)
  return (
    <Marker longitude={at.lng} latitude={at.lat} style={{ zIndex: layer }}>
      <button
        ref={ref}
        type="button"
        tabIndex={tabbable ? undefined : -1}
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
