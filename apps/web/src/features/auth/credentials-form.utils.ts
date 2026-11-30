import type { ErrorBody } from '@wandr/contract'
import { OFFLINE_RETRY } from '@/lib/offline.constants'
import type { Issue } from './credentials-form.types'

export const bodyOf = (error: unknown): ErrorBody | undefined =>
  typeof error === 'object' && error !== null && 'body' in error
    ? (error.body as ErrorBody | undefined)
    : undefined

// What the Alert says, if anything. Issues with an empty path are about the form as a whole;
// offline, it's the connection; a throttled sign-in carries its own message; any other failure
// gets the screen's own copy.
export const formMessageOf = (
  error: unknown,
  issues: Issue[],
  failureMessage: string,
  failedOffline: boolean,
) => {
  if (!error) return undefined
  if (failedOffline) return OFFLINE_RETRY
  if (issues.length > 0) {
    const messages = issues.filter((issue) => issue.path.length === 0).map((i) => i.message)
    return messages.length > 0 ? messages.join(' ') : undefined
  }
  const body = bodyOf(error)
  return body?.error.code === 'too_many_requests' ? body.error.message : failureMessage
}

export const fieldIssues = (issues: Issue[], name: string) =>
  issues.filter((issue) => issue.path[0] === name).map((issue) => ({ message: issue.message }))
