import { createContext, useContext, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

const InsideMain = createContext(false)

type FrameProps = { className?: string; children: ReactNode }

// Why: SPEC-auth-screens D4
export const MainLandmark = ({ className, children }: FrameProps) => (
  <main className={className}>
    <InsideMain.Provider value>{children}</InsideMain.Provider>
  </main>
)

// Why: SPEC-auth-screens D4
export const PageFrame = ({ className, children }: FrameProps) =>
  useContext(InsideMain) ? (
    <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
  ) : (
    <main className={cn('flex min-h-screen flex-col', className)}>{children}</main>
  )
