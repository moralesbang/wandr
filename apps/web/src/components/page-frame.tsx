import { useContext } from 'react'
import { cn } from '@/lib/utils'
import { InsideMain } from './frame.constants'
import type { FrameProps } from './frame.types'

// Why: SPEC-auth-screens D4
export const PageFrame = ({ className, children }: FrameProps) =>
  useContext(InsideMain) ? (
    <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
  ) : (
    <main className={cn('flex min-h-screen flex-col', className)}>{children}</main>
  )
