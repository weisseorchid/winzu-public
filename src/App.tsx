import {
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
import {
  InsightsPage,
  InsurersPage,
  LegalHubPage,
  LegalPage,
  NotFoundPage,
  ProjectsPage,
  StudiesPage,
  TidalStudyPage,
  DualsStudyPage,
  UmbraStudyPage,
  FractureStudyPage,
  ApocalypseStudyPage,
} from './routing/lazyPages'
import { navigate, onInternalLink } from './routing/navigate'
import { LazyRoute } from './routing/LazyRoute'
import { routePath, type Locale, type RouteId } from './routing/route'
import { useRouteState } from './routing/useRoute'
import { DocumentHead } from './seo/DocumentHead'

const DOCUMENT_ROUTES = new Set<RouteId>([
  'insights',
  'projects',
  'legal',
  'privacy',
  'terms',
  'insurers',
  'studies',
  'not-found',
])

const STUDY_ROUTES = new Set<RouteId>([
  'duals',
  'tidal',
  'umbra',
  'fracture',
  'apocalypse',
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
        className={
          DOCUMENT_ROUTES.has(route)
            ? 'main main--document'
            : STUDY_ROUTES.has(route)
              ? 'main main--study'
              : route === 'home'
                ? 'main main--home'
                : 'main'
        }
      >
        {route === 'home' ? <HomePage /> : null}
        {route === 'insights' ? (
          <PageRoute locale={locale} label={t('insights.loading')}>
            <InsightsPage />
          </PageRoute>
        ) : null}
        {route === 'projects' ? (
          <PageRoute locale={locale} label={t('projects.loading')}>
            <ProjectsPage />
          </PageRoute>
        ) : null}
        {route === 'legal' ? (
          <PageRoute locale={locale} label={t('legal.loading')}>
            <LegalHubPage onManageCookies={() => setCookiesForced(true)} />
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
        {route === 'studies' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <StudiesPage />
          </PageRoute>
        ) : null}
        {route === 'duals' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <DualsStudyPage />
          </PageRoute>
        ) : null}
        {route === 'tidal' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <TidalStudyPage />
          </PageRoute>
        ) : null}
        {route === 'umbra' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <UmbraStudyPage />
          </PageRoute>
        ) : null}
        {route === 'fracture' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <FractureStudyPage />
          </PageRoute>
        ) : null}
        {route === 'apocalypse' ? (
          <PageRoute locale={locale} label={t('studies.loading')}>
            <ApocalypseStudyPage />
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
            <a href={routePath('legal', locale)} onClick={onInternalLink}>
              {t('footer.legal')}
            </a>
          </p>
        </div>
      </footer>

      <CookieBanner
        open={bannerOpen}
        moveFocus={cookiesForced}
        onAccept={handleAccept}
        onReject={handleReject}
      />
    </div>
  )
}

function SiteHeader({ route, locale }: { route: RouteId; locale: Locale }) {
  const { t } = useMessages()

  return (
    <header className="header">
      <div className="shell header__inner">
        <a
          className="winzu-logo header-control"
          href={routePath('home', locale)}
          aria-label={t('nav.home')}
          data-tooltip={t('nav.home')}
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
