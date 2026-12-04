import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { LOCATE_TIMEOUT_MS, locationAskLabel, locationAskText } from './location-ask.constants'
import type { LocationAskProps } from './location-ask.types'

export const LocationAsk = ({ onLocated, onDone }: LocationAskProps) => {
  const [locating, setLocating] = useState(false)
  const locate = () => {
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onLocated({ lng: coords.longitude, lat: coords.latitude })
        onDone()
      },
      onDone,
      { timeout: LOCATE_TIMEOUT_MS },
    )
  }
  return (
    <section aria-label={locationAskLabel} className="flex flex-col gap-3 rounded-md border p-3">
      <p>{locationAskText}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={locating} onClick={locate}>
          Use my location
        </Button>
        <Button type="button" variant="outline" disabled={locating} onClick={onDone}>
          Not now
        </Button>
      </div>
    </section>
  )
}
