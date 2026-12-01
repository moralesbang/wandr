import { useSuspenseQuery } from '@tanstack/react-query'
import { withFindSummaries } from './find-summary.utils'
import { walkQueries } from './queries'

export const useWalk = (walkId: string) =>
  useSuspenseQuery({ ...walkQueries.detail(walkId), select: withFindSummaries }).data
