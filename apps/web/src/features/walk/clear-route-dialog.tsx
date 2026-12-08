import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { ClearRouteConfirm } from './clear-route-confirm'
import type { ClearRouteDialogProps } from './clear-route-dialog.types'

export const ClearRouteDialog = ({ disabled, onClear }: ClearRouteDialogProps) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button type="button" variant="outline" disabled={disabled}>
        Clear route
      </Button>
    </AlertDialogTrigger>
    <ClearRouteConfirm onClear={onClear} />
  </AlertDialog>
)
