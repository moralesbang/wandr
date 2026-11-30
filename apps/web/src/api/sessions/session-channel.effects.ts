import { queryClient } from '../query-client'

// Tabs of one browser share the session cookie but not their caches. When a tab signs in or
// out, it tells the others, so none keeps showing a session that's over or misses a new one.
// BroadcastChannel never delivers to the tab that posted.
const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('wandr-session')

// The rule is for window.postMessage: a BroadcastChannel only reaches this origin and takes no
// target origin.
// oxlint-disable-next-line unicorn/require-post-message-target-origin
export const announceSessionChange = () => channel?.postMessage('changed')

// In another tab: drop everything cached for the old session, then let the caller re-run the
// guards. `invalidateQueries` wouldn't be enough: the guards read the session with
// `ensureQueryData`, which answers from the cache.
export const onSessionChangeElsewhere = (rerunGuards: () => void) => {
  channel?.addEventListener('message', () => {
    queryClient.clear()
    rerunGuards()
  })
}
