import {
  redirects,
  routeById,
  routes,
  type Locale,
  type RouteId,
} from '../routes/manifest'

export type { Locale, RouteId } from '../routes/manifest'
export { dataSectionPath, isLocale, isRouteId } from '../routes/manifest'

export type RouteState = {
  id: RouteId
  locale: Locale
  pathname: string
}

/** Collapse `/index.html` and add the trailing slash Pages treats as canonical. */
export function withTrailingSlash(pathname: string): string {
  let path = pathname || '/'
  if (!path.startsWith('/')) path = `/${path}`
  if (path.length > 1 && path.endsWith('/index.html')) {
    path = path.slice(0, -'index.html'.length)
  } else if (path === '/index.html') {
    path = '/'
  }
  if (path !== '/' && !path.endsWith('/')) path = `${path}/`
  return path
}

function matchRoute(path: string) {
  return (
    routes.find(
      (route) => route.path?.es === path || route.path?.en === path,
    ) ?? null
  )
}

function matchRedirect(path: string) {
  return redirects.find((entry) => entry.from === path) ?? null
}

export function resolveRoute(pathname: string): RouteId {
  const path = withTrailingSlash(pathname)
  const route = matchRoute(path)
  if (route) return route.id
  const redirect = matchRedirect(path)
  if (redirect) return resolveRoute(redirect.to)
  return 'not-found'
}

/**
 * Canonical pathname for a known route or redirect, always with the trailing
 * slash Pages uses. Unknown paths return null and are left as typed.
 */
export function canonicalPathname(pathname: string): string | null {
  const path = withTrailingSlash(pathname)
  if (matchRoute(path)) return path
  return matchRedirect(path)?.to ?? null
}

/** English is only the `/en/` prefix, so a future `/enterprise/` stays Spanish. */
export function localeFromPathname(pathname: string): Locale {
  const path = withTrailingSlash(pathname)
  if (path === '/en/' || path.startsWith('/en/')) return 'en'
  return 'es'
}

export function readLocation(pathname: string): RouteState {
  const canonical = canonicalPathname(pathname)
  const raw = pathname.startsWith('/') ? pathname : `/${pathname || ''}`
  const path = canonical ?? (raw || '/')
  return {
    id: resolveRoute(pathname),
    locale: localeFromPathname(path),
    pathname: path || '/',
  }
}

export function sameRoute(a: RouteState, b: RouteState): boolean {
  return a.id === b.id && a.locale === b.locale && a.pathname === b.pathname
}

export function routePath(id: RouteId, locale: Locale): string {
  const path = routeById(id).path
  if (!path) throw new Error(`No public path for ${id}`)
  return path[locale]
}

/**
 * Language-switch target. Known routes use their manifest twin. A not-found
 * page goes to the other language's home, because the unknown path has no twin.
 */
export function languageSwitchHref(state: RouteState): string {
  const next: Locale = state.locale === 'es' ? 'en' : 'es'
  if (state.id === 'not-found') return routePath('home', next)
  return switchLocalePath(state.pathname, next)
}

/** Twin URL for a known path. Unknown paths gain or lose the `/en` prefix. */
export function switchLocalePath(pathname: string, locale: Locale): string {
  const path = withTrailingSlash(pathname)
  const route = matchRoute(path)
  if (route?.path) return route.path[locale]
  const redirect = matchRedirect(path)
  if (redirect) return switchLocalePath(redirect.to, locale)

  const raw = pathname.startsWith('/') ? pathname : `/${pathname || ''}`
  const english = raw === '/en' || raw.startsWith('/en/')
  if (locale === 'en') {
    if (english) return raw === '/en' ? '/en/' : raw
    return raw === '/' ? '/en/' : `/en${raw}`
  }
  if (raw === '/en' || raw === '/en/') return '/'
  if (raw.startsWith('/en/')) return raw.slice('/en'.length) || '/'
  return raw || '/'
}
