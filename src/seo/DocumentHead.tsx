import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouteState } from '../routing/useRoute'
import { applyDocumentHead } from './head'

/** Keeps `<head>` aligned with the URL after a client navigation. */
export function DocumentHead() {
  const { id, locale } = useRouteState()
  const { i18n } = useTranslation()

  useLayoutEffect(() => {
    applyDocumentHead(id, locale)
    if (i18n.resolvedLanguage !== locale) {
      void i18n.changeLanguage(locale)
    }
  }, [i18n, id, locale])

  return null
}
