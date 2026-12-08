import { useLayoutEffect, useState, type ReactNode } from 'react'
import { scrollToLocationHash } from './navigate'
import { RouteContext } from './context'
import {
  canonicalPathname,
  readLocation,
  sameRoute,
  type RouteState,
} from './route'

export function RouteProvider({
  initial,
  children,
}: {
  initial: RouteState
  children: ReactNode
}) {
  const [state, setState] = useState(initial)

  useLayoutEffect(() => {
    const sync = () => {
      const canonical = canonicalPathname(window.location.pathname)
      if (canonical && canonical !== window.location.pathname) {
        const next = `${canonical}${window.location.search}${window.location.hash}`
        window.history.replaceState(null, '', next)
      }
      const location = readLocation(window.location.pathname)
      setState((current) => (sameRoute(current, location) ? current : location))
    }

    let first = true
    const follow = () => {
      sync()
      const hash = window.location.hash
      if (!first && hash.length <= 1) window.scrollTo(0, 0)
      first = false
      if (hash.length > 1) scrollToLocationHash()
    }

    follow()
    window.addEventListener('popstate', follow)
    return () => window.removeEventListener('popstate', follow)
  }, [])

  return <RouteContext.Provider value={state}>{children}</RouteContext.Provider>
}
