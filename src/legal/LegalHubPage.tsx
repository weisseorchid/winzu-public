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
              {t('legal.privacy')}
            </a>
          </li>
          <li>
            <a href={routePath('terms', locale)} onClick={onInternalLink}>
              {t('legal.terms')}
            </a>
          </li>
          <li>
            <button
              type="button"
              className="legal-hub__cookies"
              onClick={onManageCookies}
            >
              {t('legal.manageCookies')}
            </button>
          </li>
        </ul>
      </nav>
    </article>
  )
}
