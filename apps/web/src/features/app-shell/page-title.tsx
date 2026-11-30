import { useMatches } from '@tanstack/react-router'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const SITE = 'Wandr'

const OverrideContext = createContext<(title: string | null) => void>(() => {})

export const usePageTitle = (title: string) => {
  const setOverride = useContext(OverrideContext)
  useEffect(() => {
    setOverride(title)
    return () => setOverride(null)
  }, [setOverride, title])
}

export const PageTitleHost = ({ children }: { children: ReactNode }) => {
  const [override, setOverride] = useState<string | null>(null)
  const routeTitle = useMatches({
    select: (matches) => {
      const last = matches.at(-1)
      // Why: SPEC-auth-screens D1
      if (!last || last.fullPath === '/') return null
      return last.staticData.title
    },
  })
  const title = override ?? routeTitle

  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])

  return <OverrideContext value={setOverride}>{children}</OverrideContext>
}
