import { useParams } from '@tanstack/react-router'
import { useWalk } from '@/api/walks/use-walk'
import { usePageTitle } from '@/lib/hooks/use-page-title'

export const WalkScreen = () => {
  const { walkId } = useParams({ from: '/_journal/walks/$walkId' })
  const walk = useWalk(walkId)
  usePageTitle(walk.title)
  return (
    <div className="mx-auto flex w-full max-w-measure flex-col gap-6 px-4 py-8">
      <h1 className="type-title">{walk.title}</h1>
    </div>
  )
}
