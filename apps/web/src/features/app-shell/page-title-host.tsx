import { useMatches } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { PageTitleHostProps } from './page-title-host.types'
import { OverrideContext, SITE } from './page-title.constants'

// Keeps the tab's title on the page in view: a fallback's own, else the deepest route's.
export const PageTitleHost = ({ children }: PageTitleHostProps) => {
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
