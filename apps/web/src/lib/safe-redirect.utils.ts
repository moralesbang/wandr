/**
 * The `redirect` value from the address, only if following it keeps the visitor in the app, whose
 * origin is `origin`. Anyone can write that address, so the URL parser judges it: it resolves a
 * value the way following it would, backslashes, tabs and newlines included.
 */
export const safeRedirect = (value: unknown, origin: string): string | undefined => {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined

  let url: URL
  try {
    url = new URL(value, origin)
  } catch {
    return undefined
  }
  if (url.origin !== origin) return undefined

  // `/.//evil.example` has this origin, but what is left of it is protocol-relative and leaves
  // the app when followed.
  if (url.pathname.startsWith('//')) return undefined

  // Signing in must not lead back to the screens that lead to signing in. The router reads
  // `/Sign-In` and `/%73ign-in` as Sign in too, so the path is compared decoded and lowercased;
  // one that doesn't decode is no page of the app.
  let path: string
  try {
    path = decodeURIComponent(url.pathname).toLowerCase()
  } catch {
    return undefined
  }
  if (path.startsWith('/sign-in') || path.startsWith('/sign-up')) return undefined

  // The router reads `$` in a path as a parameter to fill in, so it's escaped.
  return url.pathname.replaceAll('$', '%24') + url.search + url.hash
}
