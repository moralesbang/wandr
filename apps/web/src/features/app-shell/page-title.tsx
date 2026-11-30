import { useMatches } from '@tanstack/react-router'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const SITE = 'Wandr'

const OverrideContext = createContext<(title: string | null) => void>(() => {})

// The fallback screens name themselves: they replace a route's title while they are on screen.
export const usePageTitle = (title: string) => {
  const setOverride = useContext(OverrideContext)
  useEffect(() => {
    setOverride(title)
    return () => setOverride(null)
  }, [setOverride, title])
}

// Keeps the tab's title on the page in view: a fallback's own, else the deepest route's.
export const PageTitleHost = ({ children }: { children: ReactNode }) => {
  const [override, setOverride] = useState<string | null>(null)
  const routeTitle = useMatches({
    select: (matches) => {
      const last = matches.at(-1)
      // Home is told by its path, not its ID: its route sits under the journal layout. The
      // root's own match, all there is at an unknown address, has that path too.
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
