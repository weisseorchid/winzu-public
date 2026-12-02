import { useEffect, useState } from 'react'
import { canonicalPathname, resolveRoute, type RouteId } from './route'

export function useRoute(): RouteId {
  const [route, setRoute] = useState<RouteId>(() =>
    resolveRoute(window.location.pathname),
  )

  useEffect(() => {
    const sync = () => {
      setRoute(resolveRoute(window.location.pathname))
      const canonical = canonicalPathname(window.location.pathname)
      if (!canonical || canonical === window.location.pathname) return
      const url = `${canonical}${window.location.search}${window.location.hash}`
      window.history.replaceState(null, '', url)
    }

    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  return route
}
