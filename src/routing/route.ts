export type RouteId = 'home' | 'insurers' | 'not-found'

const INSURERS_CANONICAL = '/data/insurance'

function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/'
  }
  return pathname || '/'
}

/** Current insurers paths, plus the legacy Spanish paths they replaced. */
function isInsurersPath(path: string): boolean {
  return (
    path === '/data' ||
    path === INSURERS_CANONICAL ||
    path === '/datos' ||
    path === '/datos/seguros'
  )
}

export function resolveRoute(pathname: string): RouteId {
  const path = stripTrailingSlash(pathname)
  if (path === '/' || path === '/index.html') return 'home'
  // `/data` has no page of its own yet, so it shows the insurers view.
  // canonicalPathname replaces the URL with `/data/insurance`.
  // Legacy `/datos` and `/datos/seguros` resolve the same way.
  if (isInsurersPath(path)) return 'insurers'
  return 'not-found'
}

/**
 * Known paths collapse to one canonical pathname. `/index.html` is home.
 * Unknown paths are left as the visitor typed them.
 */
export function canonicalPathname(pathname: string): string | null {
  const path = stripTrailingSlash(pathname)
  if (path === '/' || path === '/index.html') return '/'
  if (isInsurersPath(path)) return INSURERS_CANONICAL
  return null
}
