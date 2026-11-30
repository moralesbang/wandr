import { InsideMain } from './frame.constants'
import type { FrameProps } from './frame.types'

// A layout's <main>: what renders inside it knows the page already has its landmark.
export const MainLandmark = ({ className, children }: FrameProps) => (
  <main className={className}>
    <InsideMain.Provider value>{children}</InsideMain.Provider>
  </main>
)
