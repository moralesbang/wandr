import { createContext, useContext, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

const InsideMain = createContext(false)

type FrameProps = { className?: string; children: ReactNode }

// A layout's <main>: what renders inside it knows the page already has its landmark.
export const MainLandmark = ({ className, children }: FrameProps) => (
  <main className={className}>
    <InsideMain.Provider value>{children}</InsideMain.Provider>
  </main>
)

// A page's frame: its own <main>, as tall as the screen; or, inside a layout's <main>, the
// space left under the layout's header. A fallback shown inside the journal then has neither a
// second <main> nor a full-screen block below the header.
export const PageFrame = ({ className, children }: FrameProps) =>
  useContext(InsideMain) ? (
    <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
  ) : (
    <main className={cn('flex min-h-screen flex-col', className)}>{children}</main>
  )
