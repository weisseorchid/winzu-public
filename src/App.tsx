import {
  lazy,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { CookieBanner } from './components/CookieBanner/CookieBanner'
import { LanguageSwitch } from './components/LanguageSwitch/LanguageSwitch'
import { SiteNav } from './components/SiteNav/SiteNav'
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
import { HomePage } from './home/HomePage'
import { useMessages } from './i18n/useMessages'
import { navigate, onInternalLink } from './routing/navigate'
import { LazyRoute } from './routing/LazyRoute'
import { routePath, type Locale, type RouteId } from './routing/route'
import { useRouteState } from './routing/useRoute'
import { DocumentHead } from './seo/DocumentHead'
import { GITHUB_ORG } from './site'

const InsurersPage = lazy(() =>
  import('./data/insurers/InsurersPage').then((module) => ({
    default: module.InsurersPage,
  })),
)

const InsightsPage = lazy(() =>
  import('./insights/InsightsPage').then((module) => ({
    default: module.InsightsPage,
  })),
)

const AboutPage = lazy(() =>
  import('./about/AboutPage').then((module) => ({
    default: module.AboutPage,
  })),
)

const LegalPage = lazy(() =>
  import('./legal/LegalPage').then((module) => ({
    default: module.LegalPage,
  })),
)

const NotFoundPage = lazy(() =>
  import('./not-found/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
)

const DOCUMENT_ROUTES = new Set<RouteId>([
  'insights',
  'about',
  'privacy',
  'terms',
  'insurers',
  'not-found',
])

registerBuiltInProviders()

function App() {
  const { t, locale } = useMessages()
  const { id: route } = useRouteState()
  const [cookiesForced, setCookiesForced] = useState(false)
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

  useEffect(() => {
    const redirectLegalHash = () => {
      const id = window.location.hash.replace(/^#/, '')
      if (id !== 'privacy' && id !== 'terms') return
      navigate(routePath(id, locale))
    }
    redirectLegalHash()
    window.addEventListener('hashchange', redirectLegalHash)
    return () => window.removeEventListener('hashchange', redirectLegalHash)
  }, [locale])

  function handleAccept() {
    setConsentPreferences(grantAllOptionalConsent())
    setCookiesForced(false)
  }

  function handleReject() {
    setConsentPreferences(denyAllOptionalConsent())
    setCookiesForced(false)
  }

  const bannerOpen =
    cookiesForced || (consentKnown && !hasAnsweredConsent(prefs))

  return (
    <div className="app">
      <a className="skip-link" href="#page-title">
        {t('a11y.skip')}
      </a>
      <DocumentHead />
      <SiteHeader route={route} locale={locale} />

      <main
        className={DOCUMENT_ROUTES.has(route) ? 'main main--document' : 'main'}
      >
        {route === 'home' ? <HomePage /> : null}
        {route === 'insights' ? (
          <PageRoute locale={locale} label={t('insights.loading')}>
            <InsightsPage />
          </PageRoute>
        ) : null}
        {route === 'about' ? (
          <PageRoute locale={locale} label={t('about.loading')}>
            <AboutPage />
          </PageRoute>
        ) : null}
        {route === 'privacy' || route === 'terms' ? (
          <PageRoute locale={locale} label={t('legal.loading')}>
            <LegalPage />
          </PageRoute>
        ) : null}
        {route === 'insurers' ? (
          <PageRoute locale={locale} label={t('insurers.loading')}>
            <InsurersPage />
          </PageRoute>
        ) : null}
        {route === 'not-found' ? (
          <PageRoute
            locale={locale}
            label={t('insurers.loading')}
            error={t('notFound.error')}
          >
            <NotFoundPage />
          </PageRoute>
        ) : null}
      </main>

      <footer className="site-footer">
        <div className="shell">
          <p className="site-footer__row">
            <span>{t('footer.copyright')}</span>
            <FooterDot />
            <a href={GITHUB_ORG} target="_blank" rel="noopener noreferrer">
              {t('footer.github')}
            </a>
            <FooterDot />
            <a href={routePath('privacy', locale)} onClick={onInternalLink}>
              {t('legal.privacy')}
            </a>
            <FooterDot />
            <a href={routePath('terms', locale)} onClick={onInternalLink}>
              {t('legal.terms')}
            </a>
            <FooterDot />
            <button
              type="button"
              className="site-footer__cookies"
              onClick={() => setCookiesForced(true)}
            >
              {t('footer.cookies')}
            </button>
          </p>
        </div>
      </footer>

      <CookieBanner
        open={bannerOpen}
        onAccept={handleAccept}
        onReject={handleReject}
      />
    </div>
  )
}

function FooterDot() {
  return (
    <span className="site-footer__dot" aria-hidden="true">
      ·
    </span>
  )
}

function SiteHeader({ route, locale }: { route: RouteId; locale: Locale }) {
  return (
    <header className="header">
      <div className="shell header__inner">
        <a
          className="winzu-logo"
          href={routePath('home', locale)}
          aria-current={route === 'home' ? 'page' : undefined}
          onClick={onInternalLink}
        >
          <img
            className="winzu-logo__mark"
            src="/icons/winzu_logo.svg"
            alt=""
            width={26}
            height={44}
          />
          <span className="winzu-logo__name">winzu projects</span>
        </a>
        <div className="header__actions">
          <LanguageSwitch />
          <SiteNav route={route} locale={locale} />
        </div>
      </div>
    </header>
  )
}

function PageRoute({
  children,
  locale,
  label,
  error,
}: {
  children: ReactNode
  locale: Locale
  label: string
  error?: string
}) {
  const { t } = useMessages()
  return (
    <LazyRoute
      fallback={<RouteStatus message={label} />}
      error={
        <RouteMessage
          message={error ?? label}
          action={
            <a href={routePath('home', locale)} onClick={onInternalLink}>
              {t('notFound.home')}
            </a>
          }
        />
      }
    >
      {children}
    </LazyRoute>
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
