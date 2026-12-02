/** Chart totals only. Do not read executives, shareholders, or contact fields. */

export type YearPoint = {
  year: number
  count: number
  cumulative: number
}

export type BranchBar = {
  code: string
  nameEs: string
  nameEn: string
  count: number
}

export type CountryCount = {
  /** Source country name. Empty when the register has no country. */
  key: string
  count: number
}

export type InsurerView = {
  insurerCount: number
  branchCount: number
  generatedAt: string | null
  countries: CountryCount[]
  life: BranchBar[]
  nonLife: BranchBar[]
  reinsurance: BranchBar[]
  otherLines: BranchBar[]
  provinces: { name: string; count: number }[]
  missingProvince: number
  authorizations: YearPoint[]
  branchAdditions: YearPoint[]
}

type PopulationRow = {
  province?: string | null
}

export type SlimCompany = PopulationRow & {
  company_key?: string
}

export type BranchCatalogItem = {
  code: string
  name_es: string
  name_en: string
  category: 'life' | 'non_life' | string
}

export type CompanyDetails = PopulationRow & {
  country_of_origin?: string | null
  authorization_date?: string | null
  insurance_branches?: unknown
}

export type ManifestFile = {
  generated_at?: unknown
}

const SPAIN = 'España'
const REINSURANCE_CODE = '22'

export function buildInsurerView(input: {
  slim: unknown
  branches: unknown
  manifest: unknown
  companies: unknown
}): InsurerView {
  const slim = asPopulation(input.slim)
  const companies = asCompanies(input.companies)
  const population = slim.length > 0 ? slim : companies
  const branches = asBranches(input.branches)
  const catalog = new Map(branches.map((branch) => [branch.code, branch]))

  const countryCounts = new Map<string, number>()
  const provinceCounts = new Map<string, number>()
  const lineCounts = new Map<string, number>()
  const authorizationYears: number[] = []
  const additionYears: number[] = []

  for (const company of companies) {
    const country = company.country_of_origin?.trim() ?? ''
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1)

    if (country === SPAIN) {
      const province = company.province?.trim() ?? ''
      if (province) {
        provinceCounts.set(province, (provinceCounts.get(province) ?? 0) + 1)
      }
    }

    const authorized = yearOf(company.authorization_date)
    if (authorized) authorizationYears.push(authorized)

    const codes = new Set<string>()
    for (const row of asRecords(company.insurance_branches)) {
      const code = branchCode(row.codigo)
      if (code) codes.add(code)
      const added = yearOf(row.fechaAlta)
      if (added) additionYears.push(added)
    }
    for (const code of codes) {
      lineCounts.set(code, (lineCounts.get(code) ?? 0) + 1)
    }
  }

  const life: BranchBar[] = []
  const nonLife: BranchBar[] = []
  const reinsurance: BranchBar[] = []
  const otherLines: BranchBar[] = []

  for (const [code, count] of lineCounts) {
    const branch = catalog.get(code)
    const bar: BranchBar = { code, count, ...namesFor(branch, code) }
    const group = groupOf(branch, code)
    if (group === 'life') life.push(bar)
    else if (group === 'non_life') nonLife.push(bar)
    else if (group === 'reinsurance') reinsurance.push(bar)
    else otherLines.push(bar)
  }

  return {
    insurerCount: population.length,
    branchCount: branches.length,
    generatedAt: generatedAt(input.manifest),
    countries: [...countryCounts.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort(compareCountries),
    life: life.sort(byCount),
    nonLife: nonLife.sort(byCount),
    reinsurance: reinsurance.sort(byCount),
    otherLines: otherLines.sort(byCount),
    provinces: [...provinceCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es')),
    missingProvince: population.filter((row) => !row.province?.trim()).length,
    authorizations: yearSeries(authorizationYears),
    branchAdditions: yearSeries(additionYears),
  }
}

function asPopulation(value: unknown): PopulationRow[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is PopulationRow =>
      !!item && typeof item === 'object' && !Array.isArray(item),
  )
}

function asCompanies(value: unknown): CompanyDetails[] {
  return asPopulation(value) as CompanyDetails[]
}

function asBranches(value: unknown): BranchCatalogItem[] {
  if (!Array.isArray(value)) return []
  const branches: BranchCatalogItem[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    if (typeof row.code !== 'string') continue
    if (typeof row.name_es !== 'string' || typeof row.name_en !== 'string') {
      continue
    }
    branches.push({
      code: row.code,
      name_es: row.name_es,
      name_en: row.name_en,
      category: typeof row.category === 'string' ? row.category : '',
    })
  }
  return branches
}

function asRecords(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is Record<string, unknown> =>
      !!item && typeof item === 'object' && !Array.isArray(item),
  )
}

function generatedAt(manifest: unknown): string | null {
  if (!manifest || typeof manifest !== 'object') return null
  const value = (manifest as ManifestFile).generated_at
  return typeof value === 'string' && value ? value : null
}

function branchCode(value: unknown): string | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return String(value).padStart(2, '0')
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return null
  return value.trim().padStart(2, '0')
}

function yearOf(value: unknown): number | null {
  if (typeof value !== 'string') return null
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (iso) {
    return validYear(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  }
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (dmy) {
    return validYear(Number(dmy[3]), Number(dmy[2]), Number(dmy[1]))
  }
  return null
}

function validYear(year: number, month: number, day: number): number | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  if (year < 1800 || year > 2200) return null
  return year
}

function namesFor(
  branch: BranchCatalogItem | undefined,
  code: string,
): { nameEs: string; nameEn: string } {
  if (branch) return { nameEs: branch.name_es, nameEn: branch.name_en }
  if (code === REINSURANCE_CODE) {
    return { nameEs: 'Reaseguro', nameEn: 'Reinsurance' }
  }
  return { nameEs: code, nameEn: code }
}

function groupOf(
  branch: BranchCatalogItem | undefined,
  code: string,
): 'life' | 'non_life' | 'reinsurance' | 'other' {
  if (code === REINSURANCE_CODE) return 'reinsurance'
  if (branch?.category === 'life') return 'life'
  if (branch?.category === 'non_life') return 'non_life'
  return 'other'
}

function byCount(a: BranchBar, b: BranchBar): number {
  return b.count - a.count || a.nameEn.localeCompare(b.nameEn)
}

function compareCountries(a: CountryCount, b: CountryCount): number {
  if (b.count !== a.count) return b.count - a.count
  if (!a.key) return 1
  if (!b.key) return -1
  return a.key.localeCompare(b.key, 'es')
}

function yearSeries(years: number[]): YearPoint[] {
  if (years.length === 0) return []
  let min = years[0]
  let max = years[0]
  const counts = new Map<number, number>()
  for (const year of years) {
    if (year < min) min = year
    if (year > max) max = year
    counts.set(year, (counts.get(year) ?? 0) + 1)
  }
  const points: YearPoint[] = []
  let cumulative = 0
  for (let year = min; year <= max; year += 1) {
    const count = counts.get(year) ?? 0
    cumulative += count
    points.push({ year, count, cumulative })
  }
  return points
}
