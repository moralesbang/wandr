import { InsideMain } from './frame.constants'
import type { FrameProps } from './frame.types'

export const MainLandmark = ({ className, children }: FrameProps) => (
  <main className={className}>
    <InsideMain.Provider value>{children}</InsideMain.Provider>
  </main>
)
