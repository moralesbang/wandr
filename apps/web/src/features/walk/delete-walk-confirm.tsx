import { useNavigate } from '@tanstack/react-router'
import { useDeleteWalk } from '@/api/walks/use-delete-walk'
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
import type { DeleteWalkConfirmProps } from './delete-walk-confirm.types'

// Why: SPEC-walk-screen D9
export const DeleteWalkConfirm = ({ walk }: DeleteWalkConfirmProps) => {
  const navigate = useNavigate()
  const { deleteWalk, isDeleting, error } = useDeleteWalk()
  const failedOffline = useFailedOffline(error)

  return (
    <AlertDialogContent onEscapeKeyDown={(event) => isDeleting && event.preventDefault()}>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete “{walk.title}”?</AlertDialogTitle>
        <AlertDialogDescription>
          Its finds, photos and route go with it. This can't be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      {error && (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            {failedOffline ? OFFLINE_RETRY : "Couldn't delete the walk. Try again."}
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
            deleteWalk(walk.id, { onSuccess: () => navigate({ to: '/', replace: true }) })
          }}
        >
          {isDeleting && <Spinner aria-hidden className="size-5" />}
          Delete walk
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}
