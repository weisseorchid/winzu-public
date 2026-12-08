import { useContext } from 'react'
import { RouteContext } from './context'
import type { Locale, RouteId, RouteState } from './route'

export function useRouteState(): RouteState {
  const state = useContext(RouteContext)
  if (!state) throw new Error('RouteProvider is missing')
  return state
}

export function useRoute(): RouteId {
  return useRouteState().id
}

export function useLocale(): Locale {
  return useRouteState().locale
}

export function usePathname(): string {
  return useRouteState().pathname
}
