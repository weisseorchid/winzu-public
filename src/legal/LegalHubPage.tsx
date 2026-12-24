import type { ReactNode } from 'react'
import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import './LegalPage.css'
import './LegalHubPage.css'

export type LegalHubPageProps = {
  onManageCookies: () => void
}

export function LegalHubPage({ onManageCookies }: LegalHubPageProps) {
  const { t, locale } = useMessages()

  return (
    <article className="shell legal-page">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {t('legal.hub')}
        </h1>
      </header>
      <nav className="legal-hub" aria-label={t('legal.hub')}>
        <ul className="legal-hub__list">
          <li>
            <a href={routePath('privacy', locale)} onClick={onInternalLink}>
              <PrivacyIcon />
              <span className="legal-hub__label">{t('legal.privacy')}</span>
            </a>
          </li>
          <li>
            <a href={routePath('terms', locale)} onClick={onInternalLink}>
              <TermsIcon />
              <span className="legal-hub__label">{t('legal.terms')}</span>
            </a>
          </li>
          <li>
            <button
              type="button"
              className="legal-hub__cookies"
              onClick={onManageCookies}
            >
              <CookiesIcon />
              <span className="legal-hub__label">
                {t('legal.manageCookies')}
              </span>
            </button>
          </li>
        </ul>
      </nav>
    </article>
  )
}

function HubIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="legal-hub__icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

function PrivacyIcon() {
  return (
    <HubIcon>
      <path d="M12 3.5 5.5 6v5.2c0 4.1 2.7 7.1 6.5 8.3 3.8-1.2 6.5-4.2 6.5-8.3V6z" />
    </HubIcon>
  )
}

function TermsIcon() {
  return (
    <HubIcon>
      <path d="M7 4.5h7.2L18.5 9v10.5H7z" />
      <path d="M14.2 4.5V9H18.5" />
      <path d="M9.5 12.5h6" />
      <path d="M9.5 15.5h6" />
    </HubIcon>
  )
}

function CookiesIcon() {
  return (
    <HubIcon>
      <circle cx="12" cy="12" r="8" />
      <circle cx="9.2" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="13.6" cy="9.2" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="11.2" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13.4" r="0.9" fill="currentColor" stroke="none" />
    </HubIcon>
  )
}
