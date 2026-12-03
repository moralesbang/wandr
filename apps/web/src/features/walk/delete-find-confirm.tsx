import { useDeleteFind } from '@/api/finds/use-delete-find'
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { useFailedOffline } from '@/lib/hooks/use-failed-offline'
import { OFFLINE_RETRY } from '@/lib/offline.constants'
import type { DeleteFindConfirmProps } from './delete-find-confirm.types'

export const DeleteFindConfirm = ({ walkId, findId }: DeleteFindConfirmProps) => {
  const { deleteFind, isDeleting, error } = useDeleteFind(walkId, findId)
  const failedOffline = useFailedOffline(error)

  return (
    <AlertDialogContent onEscapeKeyDown={(event) => isDeleting && event.preventDefault()}>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete this find?</AlertDialogTitle>
        <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
      </AlertDialogHeader>
      {error && (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            {failedOffline ? OFFLINE_RETRY : "Couldn't delete the find. Try again."}
          </AlertDescription>
        </Alert>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          disabled={isDeleting}
          aria-busy={isDeleting}
          onClick={(event) => {
            event.preventDefault()
            deleteFind()
          }}
        >
          {isDeleting && <Spinner aria-hidden className="size-5" />}
          Delete find
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}
