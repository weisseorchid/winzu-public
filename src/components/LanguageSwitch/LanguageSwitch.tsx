import type { SVGProps } from 'react'
import { onInternalLink } from '../../routing/navigate'
import { languageSwitchHref } from '../../routing/route'
import { useMessages } from '../../i18n/useMessages'
import { useRouteState } from '../../routing/useRoute'
import './LanguageSwitch.css'

export function LanguageSwitch() {
  const route = useRouteState()
  const { t } = useMessages()
  const locale = route.locale
  const next = locale === 'es' ? 'en' : 'es'
  const label =
    locale === 'es' ? t('nav.switchToEnglish') : t('nav.switchToSpanish')

  return (
    <a
      className="lang header-control"
      href={languageSwitchHref(route)}
      hrefLang={next}
      aria-label={label}
      data-tooltip={label}
      onClick={onInternalLink}
    >
      <GlobeIcon aria-hidden="true" focusable="false" />
    </a>
  )
}

function GlobeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg className="lang__icon" viewBox="0 0 24 24" {...props}>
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
