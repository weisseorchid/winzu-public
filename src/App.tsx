import { lazy, useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { CookieBanner } from './components/CookieBanner/CookieBanner'
import { LanguageSwitch } from './components/LanguageSwitch/LanguageSwitch'
import { SiteNav } from './components/SiteNav/SiteNav'
import { LighthouseAnimation } from './components/LighthouseAnimation/LighthouseAnimation'
import {
  applyConsentPreferences,
  denyAllOptionalConsent,
  getConsentServerSnapshot,
  getConsentSnapshot,
  grantAllOptionalConsent,
  hasAnsweredConsent,
  registerBuiltInProviders,
  setConsentPreferences,
  subscribeConsent,
} from './consent'
import { useMessages } from './i18n/useMessages'
import { LegalDialogGate } from './legal/LegalDialogGate'
import { openLegal } from './legal/legalHash'
import { onInternalLink } from './routing/navigate'
import { LazyRoute } from './routing/LazyRoute'
import { routePath, type Locale, type RouteId } from './routing/route'
import { useRouteState } from './routing/useRoute'
import { DocumentHead } from './seo/DocumentHead'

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
  const { t, locale } = useMessages()
  const { id: route } = useRouteState()
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  )
  const consentKnown = consent.status === 'known'
  const prefs = consentKnown ? consent.prefs : null

  useEffect(() => {
    if (!consentKnown) return
    applyConsentPreferences(prefs)
  }, [consentKnown, prefs])

  function handleAccept() {
    setConsentPreferences(grantAllOptionalConsent())
  }

  function handleReject() {
    setConsentPreferences(denyAllOptionalConsent())
  }

  return (
    <div className="app">
      <a className="skip-link" href="#page-title">
        {t('a11y.skip')}
      </a>
      <DocumentHead />
      <SiteHeader route={route} locale={locale} />

      <main className={route === 'insurers' ? 'main main--document' : 'main'}>
        {route === 'home' ? <Home /> : null}
        {route === 'insurers' ? (
          <LazyRoute
            fallback={<RouteStatus message={t('insurers.loading')} />}
            error={
              <RouteMessage
                message={t('insurers.error')}
                action={
                  <a href={routePath('home', locale)} onClick={onInternalLink}>
                    {t('notFound.home')}
                  </a>
                }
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
                action={
                  <a href={routePath('home', locale)} onClick={onInternalLink}>
                    {t('notFound.home')}
                  </a>
                }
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
          </nav>
        </div>
      </footer>

      <CookieBanner
        open={consentKnown && !hasAnsweredConsent(prefs)}
        onAccept={handleAccept}
        onReject={handleReject}
      />
      <LegalDialogGate />
    </div>
  )
}

function Home() {
  const { t } = useMessages()

  return (
    <div className="shell main__inner">
      <h1 id="page-title" className="visually-hidden" tabIndex={-1}>
        {t('brand.name')}
      </h1>
      <div className="lighthouse">
        <LighthouseAnimation duration={14} />
      </div>
    </div>
  )
}

function SiteHeader({ route, locale }: { route: RouteId; locale: Locale }) {
  const { t } = useMessages()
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
            {title}
          </div>
        ) : (
          <a
            className="winzu-logo"
            href={routePath('home', locale)}
            onClick={onInternalLink}
          >
            {mark}
            {title}
          </a>
        )}
        <div className="header__actions">
          <LanguageSwitch />
          <SiteNav route={route} locale={locale} />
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
