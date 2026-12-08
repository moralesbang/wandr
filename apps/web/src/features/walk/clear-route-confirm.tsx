import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { ClearRouteConfirmProps } from './clear-route-confirm.types'

export const ClearRouteConfirm = ({ onClear }: ClearRouteConfirmProps) => (
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Clear the route?</AlertDialogTitle>
      <AlertDialogDescription>Its points can't be brought back.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction variant="destructive" onClick={onClear}>
        Clear route
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
)
