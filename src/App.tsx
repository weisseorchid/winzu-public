import { lazy, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CookieBanner } from './components/CookieBanner/CookieBanner'
import { LanguageSwitch } from './components/LanguageSwitch/LanguageSwitch'
import { SiteNav } from './components/SiteNav/SiteNav'
import { LighthouseAnimation } from './components/LighthouseAnimation/LighthouseAnimation'
import {
  applyConsentPreferences,
  denyAllOptionalConsent,
  getConsentPreferences,
  grantAllOptionalConsent,
  hasAnsweredConsent,
  registerBuiltInProviders,
  setConsentPreferences,
  type ConsentPreferences,
} from './consent'
import { LocaleDocument } from './i18n/LocaleDocument'
import { LegalDialogGate } from './legal/LegalDialogGate'
import { openLegal } from './legal/legalHash'
import { onInternalLink } from './routing/navigate'
import { LazyRoute } from './routing/LazyRoute'
import type { RouteId } from './routing/route'
import { useRoute } from './routing/useRoute'

const InsurersPage = lazy(() =>
  import('./data/insurers/InsurersPage').then((module) => ({
    default: module.InsurersPage,
  })),
)

const NotFoundPage = lazy(() =>
  import('./not-found/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
)

registerBuiltInProviders()

function App() {
  const { t } = useTranslation()
  const route = useRoute()
  const [prefs, setPrefs] = useState<ConsentPreferences | null>(() =>
    getConsentPreferences(),
  )

  useEffect(() => {
    applyConsentPreferences(prefs)
  }, [prefs])

  function handleAccept() {
    const next = grantAllOptionalConsent()
    setConsentPreferences(next)
    setPrefs(next)
  }

  function handleReject() {
    const next = denyAllOptionalConsent()
    setConsentPreferences(next)
    setPrefs(next)
  }

  return (
    <div className="app">
      <LocaleDocument route={route} />
      <SiteHeader route={route} />

      <main className={route === 'insurers' ? 'main main--document' : 'main'}>
        {route === 'home' ? <Home /> : null}
        {route === 'insurers' ? (
          <LazyRoute
            fallback={<RouteStatus message={t('insurers.loading')} />}
            error={
              <RouteMessage
                message={t('insurers.error')}
                action={<a href="/">{t('notFound.home')}</a>}
              />
            }
          >
            <InsurersPage />
          </LazyRoute>
        ) : null}
        {route === 'not-found' ? (
          <LazyRoute
            fallback={<RouteStatus message={t('insurers.loading')} />}
            error={
              <RouteMessage
                message={t('notFound.error')}
                action={<a href="/">{t('notFound.home')}</a>}
              />
            }
          >
            <NotFoundPage />
          </LazyRoute>
        ) : null}
      </main>

      <footer
        className={
          route === 'home' ? 'site-footer' : 'site-footer site-footer--flow'
        }
      >
        <div className="shell site-footer__inner">
          <nav className="site-footer__nav" aria-label={t('footer.nav')}>
            <button
              type="button"
              className="ghost-link"
              onClick={() => openLegal('privacy')}
            >
              {t('legal.privacy')}
            </button>
            <button
              type="button"
              className="ghost-link"
              onClick={() => openLegal('terms')}
            >
              {t('legal.terms')}
            </button>
            {route === 'home' ? (
              <a
                className="ghost-link"
                href="/datos/seguros"
                onClick={onInternalLink}
              >
                {t('insurers.nav')}
              </a>
            ) : null}
          </nav>
        </div>
      </footer>

      <CookieBanner
        open={!hasAnsweredConsent(prefs)}
        onAccept={handleAccept}
        onReject={handleReject}
      />
      <LegalDialogGate />
    </div>
  )
}

function Home() {
  return (
    <div className="shell main__inner">
      <div className="lighthouse">
        <LighthouseAnimation duration={14} />
      </div>
    </div>
  )
}

function SiteHeader({ route }: { route: RouteId }) {
  const { t } = useTranslation()
  const title = (
    <span className="winzu-logo__title">
      <span className="winzu-logo__name">winzu</span>
      <span className="winzu-logo__tag">{t('brand.tag')}</span>
    </span>
  )
  const mark = (
    <img
      className="winzu-logo__mark"
      src="/icons/winzu_logo.svg"
      alt=""
      width={26}
      height={44}
    />
  )

  return (
    <header className="header">
      <div className="shell header__inner">
        {route === 'home' ? (
          <div className="winzu-logo">
            {mark}
            <h1 className="winzu-logo__title">
              <span className="winzu-logo__name">winzu</span>
              <span className="winzu-logo__tag">{t('brand.tag')}</span>
            </h1>
          </div>
        ) : (
          <a className="winzu-logo" href="/" onClick={onInternalLink}>
            {mark}
            {title}
          </a>
        )}
        <div className="header__actions">
          <LanguageSwitch />
          <SiteNav route={route} />
        </div>
      </div>
    </header>
  )
}

function RouteStatus({ message }: { message: string }) {
  return (
    <div className="shell route-fallback">
      <p role="status">{message}</p>
    </div>
  )
}

function RouteMessage({
  message,
  action,
}: {
  message: string
  action?: ReactNode
}) {
  return (
    <div className="shell route-fallback">
      <p role="alert">{message}</p>
      {action}
    </div>
  )
}

export default App
