import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

type AuthPanelProps = {
  title: string
  children: ReactNode
  // The line under the card that leads to the other screen.
  footer: ReactNode
}

// Sign in and Sign up are one centered column: the Contour mark, the card, the way across.
export const AuthPanel = ({ title, children, footer }: AuthPanelProps) => (
  <main className="flex min-h-screen flex-col items-center gap-6 bg-background px-4 py-12">
    <img src="/favicon.svg" alt="" width={48} height={48} className="size-12" />
    <Card className="w-full max-w-panel">
      <CardHeader>
        <h1 className="type-title">{title}</h1>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
    <p className="flex items-center type-body text-muted-foreground">{footer}</p>
  </main>
)
