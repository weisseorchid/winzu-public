import {
  assertInsightState,
  homeAction,
  homeInsights,
  navEntries,
} from './insightState'
import { insights } from './insights'

const CLUSTER = ['Alemania', 'Francia', 'Irlanda', 'Luxemburgo'] as const
const SPAIN = 'España'
const ACTIVE = 'Activa'

export type InsurerOriginFigures = {
  total: number
  cluster: number
  spain: number
  rest: number
  percent: number
  byCountry: Record<(typeof CLUSTER)[number], number>
}

type CompanyRow = {
  status?: string | null
  country_of_origin?: string | null
}

export function recomputeInsurerOrigin(
  rows: readonly CompanyRow[],
): InsurerOriginFigures {
  const byCountry = {
    Alemania: 0,
    Francia: 0,
    Irlanda: 0,
    Luxemburgo: 0,
  }
  let total = 0
  let spain = 0
  let cluster = 0
  for (const row of rows) {
    if ((row.status ?? '').trim() !== ACTIVE) continue
    total += 1
    const country = (row.country_of_origin ?? '').trim()
    if (country === SPAIN) spain += 1
    if ((CLUSTER as readonly string[]).includes(country)) {
      cluster += 1
      byCountry[country as (typeof CLUSTER)[number]] += 1
    }
  }
  if (total === 0) throw new Error('dataset has no active insurers')
  const rest = total - cluster - spain
  const percent = Math.round((cluster / total) * 100)
  return { total, cluster, spain, rest, percent, byCountry }
}

export function assertInsightFigures(rows: unknown): InsurerOriginFigures {
  assertInsightState()

  if (!Array.isArray(rows)) throw new Error('companies.json is not an array')
  const figures = recomputeInsurerOrigin(rows as CompanyRow[])

  for (const insight of insights) {
    if (insight.verified !== true) {
      throw new Error(`insight ${insight.id} is not verified`)
    }
    if (insight.chart.kind !== 'proportion') {
      throw new Error(`insight ${insight.id} chart is not a proportion`)
    }
    const values = Object.fromEntries(
      insight.chart.values.map((value) => [value.id, value.value]),
    ) as Partial<Record<'cluster' | 'spain' | 'rest', number>>
    const claimed = {
      cluster: values.cluster,
      spain: values.spain,
      rest: values.rest,
      total: (values.cluster ?? 0) + (values.spain ?? 0) + (values.rest ?? 0),
      percent: Number(insight.figure.replace(' %', '')),
    }
    for (const key of [
      'total',
      'cluster',
      'spain',
      'rest',
      'percent',
    ] as const) {
      if (claimed[key] !== figures[key]) {
        throw new Error(
          `insight ${insight.id} ${key} is ${claimed[key]}, dataset recomputed ${figures[key]}`,
        )
      }
    }
    const esTotal = new Intl.NumberFormat('es-ES', {
      useGrouping: true,
    }).format(figures.total)
    const enTotal = new Intl.NumberFormat('en-GB', {
      useGrouping: true,
    }).format(figures.total)
    if (!insight.sentence.es.includes(esTotal)) {
      throw new Error(`Spanish sentence is missing ${esTotal}`)
    }
    if (!insight.sentence.en.includes(enTotal)) {
      throw new Error(`English sentence is missing ${enTotal}`)
    }
    if (!insight.chart.aria.es.includes(esTotal)) {
      throw new Error(`Spanish chart label is missing ${esTotal}`)
    }
    for (const count of [figures.cluster, figures.spain, figures.rest]) {
      if (!insight.chart.aria.es.includes(String(count))) {
        throw new Error(`Spanish chart label is missing ${count}`)
      }
    }
    if (
      insight.asOf !== '2026-12-01' ||
      insight.meta.es !== 'Registro DGSFP · entidades activas · 1 dic 2026'
    ) {
      throw new Error(`insight ${insight.id} date copy does not match asOf`)
    }
  }

  const action = homeAction(insights)
  if (insights.length === 1 && action.kind !== 'project') {
    throw new Error('the published catalogue must use the single-project home')
  }
  if (navEntries(insights).includes('insights')) {
    throw new Error(
      'Insights stays out of the nav while fewer than two are verified',
    )
  }
  if (homeInsights(insights).length !== insights.length) {
    throw new Error('home should show the only verified insight')
  }

  console.log(
    `recomputed insight figures total=${figures.total} cluster=${figures.cluster} spain=${figures.spain} rest=${figures.rest} percent=${figures.percent} de=${figures.byCountry.Alemania} fr=${figures.byCountry.Francia} ie=${figures.byCountry.Irlanda} lu=${figures.byCountry.Luxemburgo}`,
  )
  return figures
}
