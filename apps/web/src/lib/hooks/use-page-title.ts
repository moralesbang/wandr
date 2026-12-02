import { useContext, useEffect } from 'react'
import { OverrideContext } from '@/lib/page-title.constants'

export const usePageTitle = (title: string) => {
  const setOverride = useContext(OverrideContext)
  useEffect(() => {
    setOverride(title)
    return () => setOverride(null)
  }, [setOverride, title])
}
