import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.tsx'
import { initI18n } from './i18n'
import { isLocale, isRouteId } from './routes/manifest'
import { preloadRoute } from './routing/lazyPages'
import {
  readLocation,
  type Locale,
  type RouteId,
  type RouteState,
} from './routing/route'
import { RouteProvider } from './routing/RouteProvider'
import './index.css'

if (import.meta.env.DEV) {
  void import('./webVitals').then(({ initWebVitals }) => {
    initWebVitals()
  })
}

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Missing #root')

const initial = initialRoute()

// The lazy page must already be in the module map. Otherwise hydrateRoot
// suspends inside the prerendered Suspense boundary and commits the fallback.
void Promise.all([
  initI18n(initial.locale),
  preloadRoute(initial.id).catch(() => undefined),
]).then(() => {
  const tree = (
    <StrictMode>
      <RouteProvider initial={initial}>
        <App />
      </RouteProvider>
    </StrictMode>
  )
  // Prerendered documents carry a boot record. Dev and any shell without one
  // mount into an empty root instead of hydrating it.
  if (document.getElementById('winzu-boot')) hydrateRoot(rootEl, tree)
  else createRoot(rootEl).render(tree)
})

function initialRoute(): RouteState {
  const live = readLocation(window.location.pathname)
  const boot = readBoot()
  if (!boot) return live
  if (live.id === boot.route && live.locale === boot.locale) return live
  // 404.html is reused for every unknown URL, so the first render matches the
  // Spanish shell. The layout effect then follows the real path.
  return { id: boot.route, locale: boot.locale, pathname: boot.pathname }
}

function readBoot(): {
  route: RouteId
  locale: Locale
  pathname: string
} | null {
  const node = document.getElementById('winzu-boot')
  if (!node?.textContent) return null
  try {
    const data = JSON.parse(node.textContent) as {
      route?: unknown
      locale?: unknown
      pathname?: unknown
    }
    if (typeof data.route !== 'string' || !isRouteId(data.route)) return null
    if (typeof data.locale !== 'string' || !isLocale(data.locale)) return null
    if (typeof data.pathname !== 'string' || !data.pathname.startsWith('/')) {
      return null
    }
    return { route: data.route, locale: data.locale, pathname: data.pathname }
  } catch {
    return null
  }
}
