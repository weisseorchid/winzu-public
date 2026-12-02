import type { SVGProps } from 'react'
import { onInternalLink } from '../../routing/navigate'
import { languageSwitchHref } from '../../routing/route'
import { useRouteState } from '../../routing/useRoute'
import './LanguageSwitch.css'

export function LanguageSwitch() {
  const route = useRouteState()
  const locale = route.locale
  const next = locale === 'es' ? 'en' : 'es'

  return (
    <a
      className="lang"
      href={languageSwitchHref(route)}
      hrefLang={next}
      onClick={onInternalLink}
    >
      <GlobeIcon aria-hidden="true" focusable="false" />
      <span className="lang__code">{locale === 'es' ? 'ES' : 'EN'}</span>
      <span className="visually-hidden">
        {locale === 'es' ? (
          <>
            , idioma español. Cambiar a <span lang="en">English</span>
          </>
        ) : (
          <>
            , English. Switch to <span lang="es">Español</span>
          </>
        )}
      </span>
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
