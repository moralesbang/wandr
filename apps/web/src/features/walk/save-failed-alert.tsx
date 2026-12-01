import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { SaveFailedAlertProps } from './save-failed-alert.types'

export const SaveFailedAlert = ({ ref, onRetry }: SaveFailedAlertProps) => (
  <Alert ref={ref} tabIndex={-1} variant="destructive">
    <AlertDescription className="flex flex-wrap items-center gap-2 text-current">
      Couldn't save. Your changes are still here.
      <Button type="button" variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </AlertDescription>
  </Alert>
)
