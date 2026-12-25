import type { ReactNode } from 'react'
import type { Locale } from '../routes/manifest'
import { studies } from '../studies/registry'
import { SPARK_VIEW, sparkline } from './chartGeometry'
import {
  formatDay,
  formatInt,
  formatKb,
  formatPercent,
  projectsCopy,
} from './copy'

type HistoryPoint = { date: string; insurers: number }

export type InsuranceMetrics = {
  asOf?: string
  insurersTotal?: number
  insurersWithProducts?: number
  coveragePct?: number
  productsAnalysed?: number
  history?: HistoryPoint[]
}

export type SoftwareMetrics = {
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
  const studyCount = studies.length
  const published = {
    value: formatInt(studyCount, locale),
    label: text.studies(studyCount === 1),
  }
  const gzipBytes = data?.bundle?.landingJsGzipBytes
  const bundle = isNumber(gzipBytes)
    ? {
        value: formatKb(gzipBytes, locale),
        label: text.bundle,
      }
    : null
  return (
    <Column
      row
      showStats
      stats={
        <>
          <li className="pj-stat pj-stat--main">
            <span className="pj-n">{published.value}</span>
            <span className="pj-l">{published.label}</span>
          </li>
          {bundle ? (
            <li className="pj-stat">
              <span className="pj-n">{bundle.value}</span>
              <span className="pj-l">{bundle.label}</span>
            </li>
          ) : null}
        </>
      }
      chart={null}
      asOf={data?.asOf ? text.asOf(formatDay(data.asOf, locale, true)) : null}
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
