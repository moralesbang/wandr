import { useLocation } from '@tanstack/react-router'
import { useWalks } from '@/api/walks/use-walks'
import { toolOf } from './tools.utils'
import { WORLD_VIEW } from './walk-opening.constants'
import { fittedTo, openingOf } from './walk-opening.utils'

export const useWalkOpening = (walkId: string) => {
  const isNew = useLocation({ select: (location) => toolOf(location.state) === 'add-find' })
  const { walks, isPending } = useWalks({ enabled: isNew })
  if (!isNew) return { pending: false, view: WORLD_VIEW, asks: false } as const
  if (isPending) return { pending: true } as const
  const opening = openingOf(walkId, walks ?? [])
  return opening.kind === 'fit'
    ? ({ pending: false, view: fittedTo(opening.bounds), asks: false } as const)
    : ({ pending: false, view: WORLD_VIEW, asks: true } as const)
}
