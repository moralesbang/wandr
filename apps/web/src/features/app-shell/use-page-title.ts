import { useContext, useEffect } from 'react'
import { OverrideContext } from './page-title.constants'

// The fallback screens name themselves: they replace a route's title while they are on screen.
export const usePageTitle = (title: string) => {
  const setOverride = useContext(OverrideContext)
  useEffect(() => {
    setOverride(title)
    return () => setOverride(null)
  }, [setOverride, title])
}
