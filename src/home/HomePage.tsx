import { LighthouseAnimation } from '../components/LighthouseAnimation/LighthouseAnimation'
import { homeAction, homeInsights } from '../content/insightState'
import { copy, insights } from '../content/insights'
import { useMessages } from '../i18n/useMessages'
import { InsightCard } from '../insights/InsightCard'
import { onInternalLink } from '../routing/navigate'
import { isRouteId, routePath } from '../routing/route'
import './HomePage.css'

export function HomePage() {
  const { t, locale } = useMessages()
  const action = homeAction(insights)
  const items = homeInsights(insights)
  const contributeHref = `${routePath('about', locale)}#contribute`
  const contributeClass =
    action.kind === 'contribute'
      ? 'btn btn--outline'
      : 'btn btn--outline hero__secondary'

  let cta: { href: string; label: string } | null = null
  if (action.kind === 'project') {
    if (!isRouteId(action.projectRoute)) {
      throw new Error(`Unknown project route ${action.projectRoute}`)
    }
    const insight = insights.find(
      (item) => item.projectRoute === action.projectRoute,
    )
    cta = {
      href: routePath(action.projectRoute, locale),
      label: insight ? copy(insight.cta, locale) : t('home.seeInsights'),
    }
  } else if (action.kind === 'insights') {
    cta = { href: routePath('insights', locale), label: t('home.seeInsights') }
  }

  return (
    <div className="shell home">
      <section className="hero">
        <div className="hero__copy">
          <h1 id="page-title" className="hero__title" tabIndex={-1}>
            {t('home.title')}
          </h1>
          <p className="hero__subtitle">{t('home.subtitle')}</p>
          <div className="hero__actions">
            {cta ? (
              <a
                className="btn btn--cta"
                href={cta.href}
                onClick={onInternalLink}
              >
                {cta.label}
              </a>
            ) : null}
            <a
              className={contributeClass}
              href={contributeHref}
              onClick={onInternalLink}
            >
              {t('home.contribute')}
              <span className="hero__arrow" aria-hidden="true">
                {' '}
                →
              </span>
            </a>
          </div>
        </div>
        <div className="lighthouse">
          <LighthouseAnimation duration={14} />
        </div>
      </section>
      {items.length > 0 ? (
        <section
          className="home-insights"
          aria-labelledby="home-insights-title"
        >
          <h2 id="home-insights-title" className="visually-hidden">
            Insights
          </h2>
          <ul className="insights">
            {items.map((insight) => (
              <li key={insight.id}>
                <InsightCard insight={insight} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
