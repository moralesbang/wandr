import { cn } from '@/lib/utils'
import { MapHandle } from './map-handle'
import type { RoutePointProps } from './route-point.types'

export const RoutePoint = ({ at, label, press, layer, selected, dragging }: RoutePointProps) => (
  <MapHandle at={at} label={label} press={press} layer={layer} pressed={selected}>
    <span
      className={cn(
        'size-3.5 rounded-full border-[3px] border-route bg-route-point shadow-map-marker transition-transform duration-(--duration-fast)',
        selected && 'border-map-selected bg-map-selected',
        dragging && 'scale-150 shadow-map-drag',
      )}
    />
  </MapHandle>
)
