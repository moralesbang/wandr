import { Link } from '@tanstack/react-router'
import { Signpost } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { usePageTitle } from '@/lib/hooks/use-page-title'

export const WalkNotFound = () => {
  usePageTitle('Walk not found')
  return (
    <Empty className="mx-auto max-w-measure">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Signpost aria-hidden />
        </EmptyMedia>
        <EmptyTitle>
          <h1 className="type-title">This walk isn't here.</h1>
        </EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to="/">Back to your journal</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
