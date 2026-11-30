import { PageFrame } from '@/components/page-frame'

// The Contour mark alone, as index.html shows it before the app runs.
export const LoadingMark = () => (
  <PageFrame className="items-center justify-center bg-background">
    <img src="/favicon.svg" alt="Loading" width={64} height={64} className="size-16" />
  </PageFrame>
)
