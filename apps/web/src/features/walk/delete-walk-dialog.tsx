import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DeleteWalkConfirm } from './delete-walk-confirm'
import type { DeleteWalkDialogProps } from './delete-walk-dialog.types'

// Why: SPEC-walk-screen D9
export const DeleteWalkDialog = ({ walk }: DeleteWalkDialogProps) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button variant="ghost" className="self-start text-destructive md:mt-auto">
        Delete walk
      </Button>
    </AlertDialogTrigger>
    <DeleteWalkConfirm walk={walk} />
  </AlertDialog>
)
