export type RouteId = 'home' | 'insurers' | 'not-found'

function stripTrailingSlash(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/'
  }
  return pathname || '/'
}

export function resolveRoute(pathname: string): RouteId {
  const path = stripTrailingSlash(pathname)
  if (path === '/' || path === '/index.html') return 'home'
  if (path === '/datos/seguros') return 'insurers'
  return 'not-found'
}

/**
 * Known paths collapse to one canonical pathname. `/index.html` is home.
 * Unknown paths are left as the visitor typed them.
 */
export function canonicalPathname(pathname: string): string | null {
  const path = stripTrailingSlash(pathname)
  if (path === '/' || path === '/index.html') return '/'
  if (path === '/datos/seguros') return '/datos/seguros'
  return null
}
