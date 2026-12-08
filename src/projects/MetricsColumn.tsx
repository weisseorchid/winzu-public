import type { ReactNode } from 'react'
import type { Locale } from '../routes/manifest'
import { SPARK_VIEW, sparkline, weeklyBars } from './chartGeometry'
import {
  formatDay,
  formatInt,
  formatKb,
  formatPercent,
  projectsCopy,
} from './copy'

type HistoryPoint = { date: string; insurers: number }
type WeekPoint = { weekStart: string; commits: number }

export type InsuranceMetrics = {
  asOf?: string
  insurersTotal?: number
  insurersWithProducts?: number
  coveragePct?: number
  productsAnalysed?: number
  history?: HistoryPoint[]
}

export type SoftwareMetrics = {
  commitsPerWeek?: WeekPoint[]
  commitsWindow?: number
  currentWeekPartial?: boolean
  loc?: { total?: number }
  bundle?: { landingJsGzipBytes?: number }
  asOf?: string
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function MetricsColumn({
  kind,
  insurance,
  software,
  locale,
}: {
  kind: 'data' | 'software'
  insurance?: InsuranceMetrics
  software?: SoftwareMetrics
  locale: Locale
}) {
  const text = projectsCopy(locale)
  if (kind === 'data') {
    return <InsuranceColumn data={insurance} locale={locale} text={text} />
  }
  return <SoftwareColumn data={software} locale={locale} text={text} />
}

function InsuranceColumn({
  data,
  locale,
  text,
}: {
  data?: InsuranceMetrics
  locale: Locale
  text: ReturnType<typeof projectsCopy>
}) {
  if (!data) return null
  const coverage =
    isNumber(data.coveragePct) &&
    isNumber(data.insurersWithProducts) &&
    isNumber(data.insurersTotal) &&
    data.insurersTotal > 0
      ? {
          value: formatPercent(data.coveragePct, locale),
          sentence: text.coverage(
            formatInt(data.insurersWithProducts, locale),
            formatInt(data.insurersTotal, locale),
            data.insurersWithProducts === 1,
          ),
          width: data.coveragePct,
        }
      : null
  const products = isNumber(data.productsAnalysed)
    ? {
        value: formatInt(data.productsAnalysed, locale),
        label: text.products(data.productsAnalysed === 1),
      }
    : null
  const history = data.history ?? []
  const line = sparkline(history)
  const chart =
    line && history.length >= 3
      ? {
          points: line.points,
          start: line.start,
          dot: line.dot,
          baseline: line.baseline,
          first: formatInt(history[0].insurers, locale),
          last: formatInt(history[history.length - 1].insurers, locale),
          label: text.insurersCaption,
          range: `${formatDay(history[0].date, locale, false)} → ${formatDay(history[history.length - 1].date, locale, false)}`,
          aria: text.sparkAria(
            history
              .map(
                (point) =>
                  `${formatDay(point.date, locale, true)}: ${formatInt(point.insurers, locale)}`,
              )
              .join(', '),
          ),
        }
      : null
  return (
    <Column
      showStats={Boolean(coverage || products)}
      stats={
        <>
          {coverage ? (
            <li className="pj-stat pj-stat--main">
              <span className="pj-n">{coverage.value}</span>
              <span className="pj-l">{coverage.sentence}</span>
              <span className="pj-prog" aria-hidden="true">
                <span
                  className="pj-prog__fill"
                  style={{ width: `${coverage.width}%` }}
                />
              </span>
            </li>
          ) : null}
          {products ? (
            <li className="pj-stat">
              <span className="pj-n">{products.value}</span>
              <span className="pj-l">{products.label}</span>
            </li>
          ) : null}
        </>
      }
      chart={
        chart ? (
          <figure className="pj-fig">
            <div className="pj-plot">
              <div
                className="pj-plot__gutter"
                data-value={chart.first}
                style={{ ['--spark-top' as string]: `${chart.start.y}px` }}
              >
                <span
                  className="pj-spark__val pj-spark__val--start"
                  aria-hidden="true"
                >
                  {chart.first}
                </span>
              </div>
              <div className="pj-plot__chart">
                <svg
                  className="pj-spark pj-spark--line"
                  viewBox={`0 0 ${SPARK_VIEW.width} ${SPARK_VIEW.height}`}
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={chart.aria}
                  focusable="false"
                >
                  <line
                    x1={chart.baseline.x1}
                    x2={chart.baseline.x2}
                    y1={chart.baseline.y}
                    y2={chart.baseline.y}
                    className="pj-spark__base"
                  />
                  <polyline points={chart.points} className="pj-spark__line" />
                </svg>
                <span
                  className="pj-spark__dot"
                  style={{
                    left: `${(chart.dot.x / SPARK_VIEW.width) * 100}%`,
                    top: `${(chart.dot.y / SPARK_VIEW.height) * 100}%`,
                  }}
                  aria-hidden="true"
                />
                <span
                  className="pj-spark__val pj-spark__val--end"
                  style={{
                    left: `${(chart.dot.x / SPARK_VIEW.width) * 100}%`,
                    top: `${(chart.dot.y / SPARK_VIEW.height) * 100}%`,
                  }}
                  aria-hidden="true"
                >
                  {chart.last}
                </span>
              </div>
            </div>
            <figcaption className="pj-figcap">
              <span>{chart.label}</span>
              <span>{chart.range}</span>
            </figcaption>
          </figure>
        ) : null
      }
      asOf={
        data.asOf && (coverage || products || chart)
          ? text.asOf(formatDay(data.asOf, locale, true))
          : null
      }
      row={false}
    />
  )
}

function SoftwareColumn({
  data,
  locale,
  text,
}: {
  data?: SoftwareMetrics
  locale: Locale
  text: ReturnType<typeof projectsCopy>
}) {
  if (!data) return null
  const weeks = data.commitsPerWeek ?? []
  const commits =
    isNumber(data.commitsWindow) && weeks.length > 0
      ? {
          value: formatInt(data.commitsWindow, locale),
          label: text.commits(weeks.length),
        }
      : null
  const lines = isNumber(data.loc?.total)
    ? {
        value: formatInt(data.loc.total, locale),
        label: text.lines(),
      }
    : null
  const bundle = isNumber(data.bundle?.landingJsGzipBytes)
    ? {
        value: formatKb(data.bundle.landingJsGzipBytes, locale),
        label: text.bundle,
      }
    : null
  const bars = weeklyBars(
    weeks.map((week) => week.commits),
    data.currentWeekPartial === true,
  )
  const chart =
    bars && weeks.length >= 3
      ? {
          bars,
          label: text.commitsCaption,
          range: `${formatDay(weeks[0].weekStart, locale, false)} → ${formatDay(weeks[weeks.length - 1].weekStart, locale, false)}`,
          aria: text.barsAria(
            formatDay(weeks[0].weekStart, locale, true),
            formatDay(weeks[weeks.length - 1].weekStart, locale, true),
            data.currentWeekPartial === true,
            weeks.map((week) => formatInt(week.commits, locale)).join(', '),
          ),
        }
      : null
  return (
    <Column
      row
      showStats={Boolean(lines || commits || bundle)}
      stats={
        <>
          {lines ? (
            <li className="pj-stat">
              <span className="pj-n">{lines.value}</span>
              <span className="pj-l">{lines.label}</span>
            </li>
          ) : null}
          {commits ? (
            <li className="pj-stat">
              <span className="pj-n">{commits.value}</span>
              <span className="pj-l">{commits.label}</span>
            </li>
          ) : null}
          {bundle ? (
            <li className="pj-stat">
              <span className="pj-n">{bundle.value}</span>
              <span className="pj-l">{bundle.label}</span>
            </li>
          ) : null}
        </>
      }
      chart={
        chart ? (
          <figure className="pj-fig">
            <svg
              className="pj-spark pj-spark--bars"
              viewBox="0 0 160 32"
              preserveAspectRatio="none"
              role="img"
              aria-label={chart.aria}
              focusable="false"
            >
              {chart.bars.map((bar, index) => (
                <rect
                  key={index}
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  className={`pj-bar pj-bar--${bar.kind}`}
                />
              ))}
            </svg>
            <figcaption className="pj-figcap">
              <span>{chart.label}</span>
              <span>{chart.range}</span>
            </figcaption>
          </figure>
        ) : null
      }
      asOf={
        data.asOf && (lines || commits || bundle || chart)
          ? text.asOf(formatDay(data.asOf, locale, true))
          : null
      }
    />
  )
}

function Column({
  stats,
  chart,
  asOf,
  row,
  showStats,
}: {
  stats: ReactNode
  chart: ReactNode
  asOf: string | null
  row: boolean
  showStats: boolean
}) {
  if (!showStats && !chart && !asOf) return null
  return (
    <div className="pj__fig">
      {showStats ? (
        <ul className={row ? 'pj-m pj-m--row' : 'pj-m'}>{stats}</ul>
      ) : null}
      {chart}
      {asOf ? <p className="pj-asof">{asOf}</p> : null}
    </div>
  )
}
