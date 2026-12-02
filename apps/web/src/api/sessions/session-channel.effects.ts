import { queryClient } from '../query-client'

// Why: DEC-WEB-031
const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('wandr-session')

// Why: DEC-WEB-003
// oxlint-disable-next-line unicorn/require-post-message-target-origin
export const announceSessionChange = () => channel?.postMessage('changed')

// Why: DEC-WEB-031
export const onSessionChangeElsewhere = (rerunGuards: () => void) => {
  channel?.addEventListener('message', () => {
    queryClient.clear()
    rerunGuards()
  })
}
