export const safeRedirect = (value: unknown, origin: string): string | undefined => {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined

  let url: URL
  try {
    url = new URL(value, origin)
  } catch {
    return undefined
  }
  if (url.origin !== origin) return undefined

  // Why: SPEC-auth-screens D5
  if (url.pathname.startsWith('//')) return undefined

  let path: string
  try {
    path = decodeURIComponent(url.pathname).toLowerCase()
  } catch {
    return undefined
  }
  if (path.startsWith('/sign-in') || path.startsWith('/sign-up')) return undefined

  // Why: SPEC-auth-screens D5
  return url.pathname.replaceAll('$', '%24') + url.search + url.hash
}
