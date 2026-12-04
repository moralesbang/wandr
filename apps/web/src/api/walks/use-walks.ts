import { useQuery } from '@tanstack/react-query'
import { walkQueries } from './queries'

export const useWalks = ({ enabled }: { enabled: boolean }) => {
  const { data, isPending } = useQuery({ ...walkQueries.list(), enabled })
  return { walks: data, isPending }
}
