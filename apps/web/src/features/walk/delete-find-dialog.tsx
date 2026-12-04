import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DeleteFindConfirm } from './delete-find-confirm'
import type { DeleteFindDialogProps } from './delete-find-dialog.types'

export const DeleteFindDialog = ({ walkId, findId }: DeleteFindDialogProps) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button type="button" variant="ghost" className="self-start text-destructive">
        Delete
      </Button>
    </AlertDialogTrigger>
    <DeleteFindConfirm walkId={walkId} findId={findId} />
  </AlertDialog>
)
