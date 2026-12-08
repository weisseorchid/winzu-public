import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Locale } from '../routes/manifest'
import { en } from './locales/en'
import { es } from './locales/es'

export const locales = [
  { code: 'en', label: 'ENG', nameKey: 'language.english' },
  { code: 'es', label: 'SPA', nameKey: 'language.spanish' },
] as const

export type { Locale }

const supportedLngs: Locale[] = ['es', 'en']

let starting: Promise<void> | null = null

export function initI18n(locale: Locale): Promise<void> {
  if (!starting) {
    starting = i18n
      .use(initReactI18next)
      .init({
        resources: {
          en: { translation: en },
          es: { translation: es },
        },
        lng: locale,
        fallbackLng: 'es',
        supportedLngs,
        load: 'languageOnly',
        returnNull: false,
        interpolation: {
          escapeValue: false,
        },
        react: {
          useSuspense: false,
        },
      })
      .then(() => undefined)
  }

  return starting.then(() => {
    if (i18n.resolvedLanguage === locale) return
    return i18n.changeLanguage(locale).then(() => undefined)
  })
}
