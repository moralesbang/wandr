import { cn } from '@/lib/utils'
import { MapHandle } from './map-handle'
import type { FindMarkerProps } from './find-marker.types'

export const FindMarker = ({ at, title, press, layer, open, dragging, draft }: FindMarkerProps) => (
  <MapHandle at={at} label={title} press={press} layer={layer} pressed={open} tabbable={false}>
    <span
      className={cn(
        'size-6 rounded-full border-2 border-find-foreground bg-find shadow-map-marker transition-transform duration-(--duration-fast)',
        open && 'ring-2 ring-map-selected ring-offset-1 ring-offset-find-foreground',
        draft && 'border-dashed',
        dragging && 'scale-125 shadow-map-drag',
      )}
    />
  </MapHandle>
)
