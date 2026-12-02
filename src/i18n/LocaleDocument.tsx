import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { RouteId } from '../routing/route'

const TITLE = {
  home: 'meta.title',
  insurers: 'insurers.meta.title',
  'not-found': 'notFound.meta.title',
} as const satisfies Record<RouteId, string>

const ROBOTS = 'robots'

export function LocaleDocument({ route }: { route: RouteId }) {
  const { i18n } = useTranslation()

  useLayoutEffect(() => {
    const sync = () => {
      document.documentElement.lang = i18n.resolvedLanguage ?? 'en'
      document.title = i18n.t(TITLE[route])
      syncRobots(route === 'not-found')
    }

    sync()
    i18n.on('languageChanged', sync)
    return () => {
      i18n.off('languageChanged', sync)
      if (route === 'not-found') syncRobots(false)
    }
  }, [i18n, route])

  return null
}

function syncRobots(noindex: boolean) {
  const current = document.querySelector(`meta[name="${ROBOTS}"]`)
  if (!noindex) {
    current?.remove()
    return
  }
  const meta = current ?? document.createElement('meta')
  meta.setAttribute('name', ROBOTS)
  meta.setAttribute('content', 'noindex')
  if (!current) document.head.appendChild(meta)
}
