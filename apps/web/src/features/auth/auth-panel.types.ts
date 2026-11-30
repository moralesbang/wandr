import type { ReactNode } from 'react'

export type AuthPanelProps = {
  title: string
  children: ReactNode
  // The line under the card that leads to the other screen.
  footer: ReactNode
}
