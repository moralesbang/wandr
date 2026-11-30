import { useSuspenseQuery } from '@tanstack/react-query'
import { sessionQueries } from './queries'

export const useSession = () => useSuspenseQuery(sessionQueries.current()).data
