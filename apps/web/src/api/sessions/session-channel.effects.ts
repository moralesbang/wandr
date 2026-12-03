import { queryClient } from '../query-client'

const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('wandr-session')

// oxlint-disable-next-line unicorn/require-post-message-target-origin
export const announceSessionChange = () => channel?.postMessage('changed')

export const onSessionChangeElsewhere = (rerunGuards: () => void) => {
  channel?.addEventListener('message', () => {
    queryClient.clear()
    rerunGuards()
  })
}
