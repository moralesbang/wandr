import { useContext } from 'react'
import { cn } from '@/lib/utils'
import { InsideMain } from './frame.constants'
import type { FrameProps } from './frame.types'

// A page's frame: its own <main>, as tall as the screen; or, inside a layout's <main>, the
// space left under the layout's header. A fallback shown inside the journal then has neither a
// second <main> nor a full-screen block below the header.
export const PageFrame = ({ className, children }: FrameProps) =>
  useContext(InsideMain) ? (
    <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
  ) : (
    <main className={cn('flex min-h-screen flex-col', className)}>{children}</main>
  )
