import { queryClient } from '../query-client'

// Why: SPEC-auth-screens D2
const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('wandr-session')

// Why: DEC-WEB-003
// oxlint-disable-next-line unicorn/require-post-message-target-origin
export const announceSessionChange = () => channel?.postMessage('changed')

// Why: SPEC-auth-screens D2
export const onSessionChangeElsewhere = (rerunGuards: () => void) => {
  channel?.addEventListener('message', () => {
    queryClient.clear()
    rerunGuards()
  })
}
