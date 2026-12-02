import { useLayoutEffect, useState, type ReactNode } from 'react'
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

    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  return <RouteContext.Provider value={state}>{children}</RouteContext.Provider>
}
