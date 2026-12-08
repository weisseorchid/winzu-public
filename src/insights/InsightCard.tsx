import { copy, type Insight } from '../content/insights'
import { onInternalLink } from '../routing/navigate'
import { isRouteId, routePath } from '../routing/route'
import type { Locale } from '../routes/manifest'
import './InsightCard.css'

export function InsightCard({
  insight,
  locale,
}: {
  insight: Insight
  locale: Locale
}) {
  if (!isRouteId(insight.projectRoute)) {
    throw new Error(`Unknown project route ${insight.projectRoute}`)
  }
  const href = routePath(insight.projectRoute, locale)

  return (
    <article className="insight">
      <div className="insight__copy">
        <p className="insight__meta">{copy(insight.meta, locale)}</p>
        <p className="insight__figure">
          <em>{insight.figure}</em>
        </p>
        <p className="insight__sentence">{copy(insight.sentence, locale)}</p>
        <a
          className="text-link btn--link-arrow"
          href={href}
          onClick={onInternalLink}
        >
          {copy(insight.linkLabel, locale)}
          <span aria-hidden="true">→</span>
        </a>
      </div>
      <div className="insight__chart">
        <p className="insight__chart-label">
          {copy(insight.chart.label, locale)}
        </p>
        <div
          className="insight__bar"
          role="img"
          aria-label={copy(insight.chart.aria, locale)}
        >
          {insight.chart.values.map((value) => (
            <span
              key={value.id}
              className={
                value.highlight
                  ? 'insight__seg insight__seg--highlight'
                  : 'insight__seg'
              }
              style={{ flexGrow: value.value }}
            />
          ))}
        </div>
        <ul className="insight__legend">
          {insight.chart.values.map((value) => (
            <li key={value.id}>
              <span
                className={
                  value.highlight
                    ? 'insight__swatch insight__swatch--highlight'
                    : 'insight__swatch'
                }
                aria-hidden="true"
              />
              <span className="insight__count">{value.value}</span>{' '}
              {copy(value.label, locale)}
            </li>
          ))}
        </ul>
        <p className="insight__source">{copy(insight.source, locale)}</p>
      </div>
    </article>
  )
}
