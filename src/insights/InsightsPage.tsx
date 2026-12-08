import { homeInsights } from '../content/insightState'
import { insights } from '../content/insights'
import { useMessages } from '../i18n/useMessages'
import { InsightCard } from './InsightCard'
import './InsightsPage.css'

export function InsightsPage() {
  const { t, locale } = useMessages()
  const items = homeInsights(insights, insights.length)

  return (
    <article className="shell insights-page">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {t('insights.title')}
        </h1>
        <p className="doc-lede">{t('insights.lede')}</p>
      </header>
      <ul className="insights">
        {items.map((insight) => (
          <li key={insight.id}>
            <InsightCard insight={insight} locale={locale} />
          </li>
        ))}
      </ul>
    </article>
  )
}
