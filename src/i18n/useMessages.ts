import { useTranslation } from 'react-i18next'
import { useLocale } from '../routing/useRoute'

/** Translations follow the URL locale, not the detector or a stored preference. */
export function useMessages() {
  const locale = useLocale()
  const { i18n } = useTranslation()
  const t = i18n.getFixedT(locale)
  return { t, locale, i18n }
}
