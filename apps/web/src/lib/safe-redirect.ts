/**
 * The `redirect` value from the address, only if following it keeps the visitor in the app.
 * Anyone can write that address, so the URL parser judges it: it resolves a value the way
 * following it would, backslashes, tabs and newlines included.
 */
export const safeRedirect = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined

  let url: URL
  try {
    url = new URL(value, location.origin)
  } catch {
    return undefined
  }
  if (url.origin !== location.origin) return undefined

  // `/.//evil.example` has this origin, but what is left of it is protocol-relative and leaves
  // the app when followed.
  if (url.pathname.startsWith('//')) return undefined

  // Signing in must not lead back to the screens that lead to signing in.
  if (url.pathname.startsWith('/sign-in') || url.pathname.startsWith('/sign-up')) return undefined

  return url.pathname + url.search + url.hash
}
