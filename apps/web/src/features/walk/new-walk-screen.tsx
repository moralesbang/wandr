import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { NewWalkForm } from './new-walk-form'

export const NewWalkScreen = () => (
  <div className="flex flex-1 justify-center px-4 py-8">
    <Card className="h-fit w-full max-w-panel">
      <CardHeader>
        <h1 className="type-title">New walk</h1>
      </CardHeader>
      <CardContent>
        <NewWalkForm />
      </CardContent>
    </Card>
  </div>
)
