import { useMatches } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { PageTitleHostProps } from './page-title-host.types'
import { OverrideContext, SITE } from '@/lib/page-title.constants'

export const PageTitleHost = ({ children }: PageTitleHostProps) => {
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
