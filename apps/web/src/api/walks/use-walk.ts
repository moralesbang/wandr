import { useSuspenseQuery } from '@tanstack/react-query'
import { walkQueries } from './queries'

export const useWalk = (walkId: string) => useSuspenseQuery(walkQueries.detail(walkId)).data
