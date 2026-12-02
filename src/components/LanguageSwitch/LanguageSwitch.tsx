import { onInternalLink } from '../../routing/navigate'
import { languageSwitchHref } from '../../routing/route'
import { useRouteState } from '../../routing/useRoute'
import './LanguageSwitch.css'

const LABEL = {
  es: 'Idioma: Español. Cambiar a English',
  en: 'Language: English. Switch to Español',
} as const

const CODE = { es: 'ES', en: 'EN' } as const

export function LanguageSwitch() {
  const route = useRouteState()
  const next = route.locale === 'es' ? 'en' : 'es'

  return (
    <a
      className="lang"
      href={languageSwitchHref(route)}
      hrefLang={next}
      lang={next}
      aria-label={LABEL[route.locale]}
      onClick={onInternalLink}
    >
      <GlobeIcon />
      <span className="lang__code">{CODE[route.locale]}</span>
    </a>
  )
}

function GlobeIcon() {
  return (
    <svg className="lang__icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="4"
        ry="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3 12h18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
