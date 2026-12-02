export const SITE_ORIGIN = 'https://winzu.es'

export function absoluteUrl(pathname: string): string {
  if (pathname === '/') return `${SITE_ORIGIN}/`
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`
  return `${SITE_ORIGIN}${path}`
}
