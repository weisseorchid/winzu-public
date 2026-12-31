import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react'
import { ExternalText } from '../../components/ExternalText'
import { Card } from '../../components/Card/Card'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import { routePath } from '../../routing/route'
import { INSURANCE_CODE_REPO } from '../../site'
import {
  ChartFigure,
  HorizontalBarChart,
  TimeSeriesChart,
  type BarRow,
} from './charts'
import { countryIso, countryLabel, isEuropeMapIso } from './countries'
import { EuropeChoropleth } from './EuropeChoropleth'
import { loadInsurerView } from './loadInsurers'
import type { BranchBar, InsurerView, YearPoint } from './model'
import './InsurersPage.css'

const LiquidGlassLineChart = lazy(() =>
  import('./glass/LiquidGlassLineChart').then((module) => ({
    default: module.LiquidGlassLineChart,
  })),
)

const PACKAGE_NAME = '@winzu/insurance-product-data-spain@0.1.0'

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; view: InsurerView }

export function InsurersPage() {
  const { t, locale } = useMessages()
  const { state, retry } = useInsurerView()

  return (
    <article className="shell insurers">
      <header className="insurers__header">
        <nav className="insurers__crumb" aria-label={t('insurers.breadcrumb')}>
          <ol>
            <li>
              <a href={routePath('insights', locale)} onClick={onInternalLink}>
                {t('nav.insights')}
              </a>
            </li>
            <li>
              <span className="insurers__crumb-mark" aria-hidden="true">
                ›
              </span>
              <span aria-current="page">{t('insurers.heading')}</span>
            </li>
          </ol>
        </nav>
        <h1 id="page-title" className="insurers__title" tabIndex={-1}>
          {t('insurers.heading')}
        </h1>
        <p className="insurers__lede">{t('insurers.lede')}</p>
      </header>

      <section className="insurers__scope" aria-labelledby="insurance-scope">
        <h2 className="insurers__scope-title" id="insurance-scope">
          {t('insurers.scope.title')}
        </h2>
        <p className="insurers__scope-intro">{t('insurers.scope.intro')}</p>
        <ul className="insurers__scope-list">
          <li>{t('insurers.scope.origin')}</li>
          <li>{t('insurers.scope.lines')}</li>
          <li>{t('insurers.scope.dates')}</li>
        </ul>
        <p className="insurers__scope-limits">{t('insurers.scope.limits')}</p>
      </section>

      {state.status === 'loading' ? (
        <p className="insurers__status" role="status">
          {t('insurers.loadingData')}
        </p>
      ) : null}

      {state.status === 'error' ? (
        <div className="insurers__status" role="alert">
          <p>{t('insurers.error')}</p>
          <button type="button" className="insurers__retry" onClick={retry}>
            {t('insurers.retry')}
          </button>
        </div>
      ) : null}

      {state.status === 'ready' ? <InsurerCharts view={state.view} /> : null}

      <p className="insurers__source">
        {t('insurers.source', { pkg: PACKAGE_NAME })}{' '}
        <a href={INSURANCE_CODE_REPO} target="_blank" rel="noopener noreferrer">
          <ExternalText>{t('insurers.code')}</ExternalText>
        </a>
      </p>
    </article>
  )
}

function useInsurerView() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    loadInsurerView().then(
      (view) => {
        if (!cancelled) setState({ status: 'ready', view })
      },
      () => {
        if (!cancelled) setState({ status: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  return {
    state,
    retry: () => {
      setState({ status: 'loading' })
      setAttempt((value) => value + 1)
    },
  }
}

function InsurerCharts({ view }: { view: InsurerView }) {
  const { t, locale: language } = useMessages()
  const format = useMemo(() => {
    const number = new Intl.NumberFormat(language, { useGrouping: true })
    return (value: number) => number.format(value)
  }, [language])

  return (
    <>
      <dl className="kpi">
        <div className="kpi__item">
          <dt className="kpi__label">{t('insurers.kpi.insurers')}</dt>
          <dd className="kpi__value">{format(view.insurerCount)}</dd>
        </div>
        <div className="kpi__item">
          <dt className="kpi__label">{t('insurers.kpi.branches')}</dt>
          <dd className="kpi__value">{format(view.branchCount)}</dd>
        </div>
        <div className="kpi__item">
          <dt className="kpi__label">{t('insurers.kpi.generated')}</dt>
          <dd className="kpi__value kpi__value--date">
            {formatGenerated(view.generatedAt, language)}
          </dd>
        </div>
      </dl>

      <CountryChart view={view} format={format} language={language} />
      <LineChart view={view} format={format} language={language} />
      <ProvinceChart view={view} format={format} />
      <YearChart
        title={t('insurers.authorizations.title')}
        note={t('insurers.authorizations.note')}
        tableLabel={t('insurers.authorizations.table')}
        yearHeader={t('insurers.authorizations.year')}
        annualHeader={t('insurers.authorizations.annual')}
        cumulativeHeader={t('insurers.authorizations.cumulative')}
        annualLabel={t('insurers.series.annual')}
        cumulativeLabel={t('insurers.series.cumulative')}
        points={view.authorizations}
        format={format}
        glass
      />
      <YearChart
        title={t('insurers.branchYears.title')}
        note={t('insurers.branchYears.note')}
        tableLabel={t('insurers.branchYears.table')}
        yearHeader={t('insurers.branchYears.year')}
        annualHeader={t('insurers.branchYears.annual')}
        cumulativeHeader={t('insurers.branchYears.cumulative')}
        annualLabel={t('insurers.series.annual')}
        cumulativeLabel={t('insurers.series.cumulative')}
        points={view.branchAdditions}
        format={format}
      />
    </>
  )
}

function CountryChart({
  view,
  format,
  language,
}: {
  view: InsurerView
  format: (value: number) => string
  language: string
}) {
  const { t } = useMessages()
  const titleId = useId()

  const mapCountries = useMemo(() => {
    const byIso = new Map<
      string,
      { iso: string; label: string; value: number }
    >()
    for (const country of view.countries) {
      if (!country.key) continue
      const iso = countryIso(country.key)
      if (!iso || !isEuropeMapIso(iso)) continue
      const existing = byIso.get(iso)
      byIso.set(iso, {
        iso,
        label: countryLabel(country.key, language),
        value: (existing?.value ?? 0) + country.count,
      })
    }
    return [...byIso.values()]
  }, [view.countries, language])

  const outsideCount = useMemo(() => {
    let sum = 0
    for (const country of view.countries) {
      if (!country.key) {
        sum += country.count
        continue
      }
      const iso = countryIso(country.key)
      if (!iso || !isEuropeMapIso(iso)) sum += country.count
    }
    return sum
  }, [view.countries])

  const tableRows = view.countries.map((country) => [
    country.key
      ? countryLabel(country.key, language)
      : t('insurers.countries.unknown'),
    format(country.count),
  ])

  return (
    <section className="insurers__section">
      <ChartFigure
        titleId={titleId}
        title={t('insurers.countries.title')}
        note={t('insurers.countries.note')}
        tableLabel={t('insurers.countries.table')}
        columns={[
          { header: t('insurers.countries.country') },
          { header: t('insurers.countries.insurers'), numeric: true },
        ]}
        rows={tableRows}
      >
        <Card className="chart__plot">
          {mapCountries.length === 0 ? (
            <p className="chart__empty">{t('insurers.empty')}</p>
          ) : (
            <>
              <EuropeChoropleth
                countries={mapCountries}
                labelledBy={titleId}
                format={format}
              />
              {outsideCount > 0 ? (
                <p className="europe-map__outside">
                  {t('insurers.countries.outside', {
                    count: format(outsideCount),
                  })}
                </p>
              ) : null}
            </>
          )}
        </Card>
      </ChartFigure>
    </section>
  )
}

function LineChart({
  view,
  format,
  language,
}: {
  view: InsurerView
  format: (value: number) => string
  language: string
}) {
  const { t } = useMessages()
  const titleId = useId()
  const lifeId = useId()
  const nonLifeId = useId()
  const reinsuranceId = useId()
  const otherId = useId()

  const groups = [
    {
      id: lifeId,
      title: t('insurers.lines.life'),
      rows: branchRows(view.life, language),
    },
    {
      id: nonLifeId,
      title: t('insurers.lines.nonLife'),
      rows: branchRows(view.nonLife, language),
    },
    {
      id: reinsuranceId,
      title: t('insurers.lines.reinsurance'),
      rows: branchRows(view.reinsurance, language),
    },
    {
      id: otherId,
      title: t('insurers.lines.other'),
      rows: branchRows(view.otherLines, language),
    },
  ].filter((group) => group.rows.length > 0)

  const tableRows = groups.flatMap((group) =>
    group.rows.map((row) => [group.title, row.label, format(row.value)]),
  )

  return (
    <section className="insurers__section">
      <ChartFigure
        titleId={titleId}
        title={t('insurers.lines.title')}
        note={t('insurers.lines.note')}
        tableLabel={t('insurers.lines.table')}
        columns={[
          { header: t('insurers.lines.group') },
          { header: t('insurers.lines.line') },
          { header: t('insurers.lines.insurers'), numeric: true },
        ]}
        rows={tableRows}
      >
        <Card className="chart__plot">
          {groups.length === 0 ? (
            <p className="chart__empty">{t('insurers.empty')}</p>
          ) : (
            groups.map((group) => {
              const labelledBy = group.rows.length > 1 ? group.id : titleId
              return (
                <div className="chart__group" key={group.id}>
                  {group.rows.length > 1 ? (
                    <h3 className="chart__group-title" id={group.id}>
                      {group.title}
                    </h3>
                  ) : null}
                  <HorizontalBarChart
                    rows={group.rows}
                    labelledBy={labelledBy}
                    format={format}
                  />
                </div>
              )
            })
          )}
        </Card>
      </ChartFigure>
    </section>
  )
}

function ProvinceChart({
  view,
  format,
}: {
  view: InsurerView
  format: (value: number) => string
}) {
  const { t } = useMessages()
  const titleId = useId()
  const rows: BarRow[] = view.provinces.map((province) => ({
    id: province.name,
    label: province.name,
    value: province.count,
  }))

  return (
    <section className="insurers__section">
      <ChartFigure
        titleId={titleId}
        title={t('insurers.provinces.title')}
        note={t('insurers.provinces.note', {
          missing: format(view.missingProvince),
          total: format(view.insurerCount),
        })}
        tableLabel={t('insurers.provinces.table')}
        columns={[
          { header: t('insurers.provinces.province') },
          { header: t('insurers.provinces.insurers'), numeric: true },
        ]}
        rows={rows.map((row) => [row.label, format(row.value)])}
      >
        <Card className="chart__plot">
          {rows.length === 0 ? (
            <p className="chart__empty">{t('insurers.empty')}</p>
          ) : (
            <HorizontalBarChart
              rows={rows}
              labelledBy={titleId}
              format={format}
            />
          )}
        </Card>
      </ChartFigure>
    </section>
  )
}

function YearChart({
  title,
  note,
  tableLabel,
  yearHeader,
  annualHeader,
  cumulativeHeader,
  annualLabel,
  cumulativeLabel,
  points,
  format,
  glass = false,
}: {
  title: string
  note: string
  tableLabel: string
  yearHeader: string
  annualHeader: string
  cumulativeHeader: string
  annualLabel: string
  cumulativeLabel: string
  points: YearPoint[]
  format: (value: number) => string
  glass?: boolean
}) {
  const { t } = useMessages()
  const titleId = useId()

  return (
    <section className="insurers__section">
      <ChartFigure
        titleId={titleId}
        title={title}
        note={note}
        tableLabel={tableLabel}
        columns={[
          { header: yearHeader },
          { header: annualHeader, numeric: true },
          { header: cumulativeHeader, numeric: true },
        ]}
        rows={points.map((point) => [
          String(point.year),
          format(point.count),
          format(point.cumulative),
        ])}
      >
        <Card className="chart__plot">
          {points.length === 0 ? (
            <p className="chart__empty">{t('insurers.empty')}</p>
          ) : glass ? (
            <Suspense
              fallback={
                <div className="glass-chart-fallback" aria-hidden="true" />
              }
            >
              <LiquidGlassLineChart
                points={points}
                labelledBy={titleId}
                format={format}
                annualLabel={t('insurers.glass.annual')}
                cumulativeLabel={t('insurers.glass.cumulative')}
                modeLabel={t('insurers.glass.mode')}
                plotLabel={t('insurers.glass.plot')}
              />
            </Suspense>
          ) : (
            <TimeSeriesChart
              points={points}
              labelledBy={titleId}
              format={format}
              annualLabel={annualLabel}
              cumulativeLabel={cumulativeLabel}
            />
          )}
        </Card>
      </ChartFigure>
    </section>
  )
}

function branchRows(bars: BranchBar[], language: string): BarRow[] {
  const spanish = language.startsWith('es')
  return bars.map((bar) => ({
    id: bar.code,
    label: spanish ? bar.nameEs : bar.nameEn,
    value: bar.count,
  }))
}

function formatGenerated(iso: string | null, locale: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}
