import type { Ref } from 'react'

export type SaveFailedAlertProps = {
  ref?: Ref<HTMLDivElement>
  onRetry: () => void
}
