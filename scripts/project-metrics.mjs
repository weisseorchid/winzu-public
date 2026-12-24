#!/usr/bin/env node
// Builds src/content/project-metrics.json. Every block is optional.
// A source that fails is skipped with a warning; the process still exits 0.
// Without DATA_REPO the insurance block is left as the committed snapshot
// (same idea as contributors.json). Software is recomputed from this repo.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { landingGzip } from './landing-gzip.mjs'

const JS_SENTINEL = 101010101
const CSS_SENTINEL = 202020202

const root = resolve(import.meta.dirname, '..')
const target =
  process.env.OUT || resolve(root, 'src/content/project-metrics.json')

const git = (cwd, args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  })

const iso = (date) => date.toISOString().slice(0, 10)

function monday(date) {
  const next = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
  next.setUTCDate(next.getUTCDate() - ((next.getUTCDay() + 6) % 7))
  return next
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0)
}

function readSnapshot() {
  try {
    const data = JSON.parse(readFileSync(target, 'utf8'))
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function insuranceFromPackage(dataRepo) {
  const pkg = resolve(
    root,
    'node_modules/@winzu/insurance-product-data-spain/dist',
  )
  const manifest = JSON.parse(
    readFileSync(resolve(pkg, 'manifest.json'), 'utf8'),
  )
  const products = JSON.parse(
    readFileSync(resolve(pkg, 'products.json'), 'utf8'),
  )
  const companies = JSON.parse(
    readFileSync(resolve(pkg, 'companies.json'), 'utf8'),
  )
  const active = companies.filter(
    (company) => company.status === 'Activa',
  ).length
  const withProducts = new Set(
    products
      .map((product) => product.company_key)
      .filter((key) => typeof key === 'string' && key.length > 0),
  )
  if (active !== manifest.counts.companies) {
    throw new Error('active companies != manifest')
  }
  if (active === 0) throw new Error('dataset has no active insurers')
  const insurance = {
    asOf: String(manifest.generated_at).slice(0, 10),
    insurersTotal: active,
    insurersWithProducts: withProducts.size,
    coveragePct: +((withProducts.size / active) * 100).toFixed(2),
    productsTotal: manifest.counts.products,
    productsAnalysed: manifest.counts.products_with_analysis,
  }
  if (dataRepo && existsSync(dataRepo)) {
    try {
      const log = git(dataRepo, [
        'log',
        '--reverse',
        '--format=%H %ad',
        '--date=short',
        '--',
        'data/products_by_insurance_company',
      ]).trim()
      const pattern =
        /^data\/products_by_insurance_company\/[^/]+\/index\.json$/
      const points = []
      for (const line of log ? log.split('\n') : []) {
        const [hash, date] = line.split(' ')
        if (!hash || !date) continue
        // -z keeps non-ASCII paths unquoted. Default core.quotePath on CI
        // would otherwise hide folders such as mapfre_españa_… from the regex.
        const names = git(dataRepo, [
          'ls-tree',
          '-r',
          '--name-only',
          '-z',
          hash,
          'data/products_by_insurance_company',
        ])
        const insurers = names
          .split('\0')
          .filter((path) => pattern.test(path)).length
        const previous = points[points.length - 1]
        if (!previous || previous.insurers !== insurers) {
          points.push({ date, insurers })
        }
      }
      if (
        points.length >= 2 &&
        points[points.length - 1].insurers === insurance.insurersWithProducts
      ) {
        insurance.history = points
      } else {
        console.warn(
          'insurance history skipped: reconstructed counts do not match the dataset',
        )
      }
    } catch (error) {
      console.error('insurance history skipped:', error.message)
    }
  }
  if (!insurance.history) {
    const previousHistory = readSnapshot().insurance?.history
    if (
      Array.isArray(previousHistory) &&
      previousHistory.length >= 2 &&
      previousHistory[previousHistory.length - 1]?.insurers ===
        insurance.insurersWithProducts
    ) {
      insurance.history = previousHistory
      console.warn('insurance history: kept the committed snapshot')
    }
  }
  return insurance
}

function softwareBlock() {
  const now = new Date()
  const authored = git(root, [
    'log',
    '--reverse',
    '--no-merges',
    '--format=%aI',
  ])
    .trim()
    .split('\n')
    .filter(Boolean)
  if (authored.length === 0) throw new Error('no commits')
  const first = new Date(authored[0])
  const thisMonday = monday(now)
  const weeksOld = Math.floor((thisMonday - monday(first)) / (7 * 864e5)) + 1
  const count = Math.min(12, Math.max(1, weeksOld))
  const counts = new Array(count).fill(0)
  for (const stamp of git(root, ['log', '--no-merges', '--format=%aI'])
    .trim()
    .split('\n')) {
    if (!stamp) continue
    const index = Math.floor(
      (thisMonday - monday(new Date(stamp))) / (7 * 864e5),
    )
    if (index >= 0 && index < count) counts[index] += 1
  }
  const commitsPerWeek = counts
    .reverse()
    .map((commits, index) => ({
      weekStart: iso(
        new Date(thisMonday.getTime() - (count - 1 - index) * 7 * 864e5),
      ),
      commits,
    }))
    .filter((week, index, weeks) => {
      const started = weeks.slice(0, index + 1).some((item) => item.commits > 0)
      return started
    })
  const software = {
    commitsPerWeek,
    commitsWindow: sum(commitsPerWeek.map((week) => week.commits)),
    currentWeekPartial: true,
  }
  const languages = {
    ts: 'TypeScript',
    tsx: 'TypeScript',
    css: 'CSS',
    mjs: 'JavaScript',
    js: 'JavaScript',
  }
  const byLanguage = {}
  for (const path of git(root, ['ls-files']).split('\n')) {
    if (!path || path.startsWith('public/') || path.startsWith('dist/'))
      continue
    const ext = path.split('.').pop()
    const language = languages[ext]
    if (!language) continue
    const lines = readFileSync(resolve(root, path), 'utf8')
      .split('\n')
      .filter((line) => line.trim()).length
    byLanguage[language] = (byLanguage[language] || 0) + lines
  }
  software.loc = { total: sum(Object.values(byLanguage)), byLanguage }
  software.bundle = {
    landingJsGzipBytes: JS_SENTINEL,
    landingCssGzipBytes: CSS_SENTINEL,
  }
  software.asOf = iso(now)
  return software
}

function patchBundle(jsBytes, cssBytes) {
  const dir = resolve(root, 'dist/assets')
  const name = readdirSync(dir).find(
    (file) => file.startsWith('ProjectsPage-') && file.endsWith('.js'),
  )
  if (!name) throw new Error('projects chunk is missing from dist/assets')
  const file = resolve(dir, name)
  let text = readFileSync(file, 'utf8')
  const jsNeedle = `landingJsGzipBytes:${JS_SENTINEL}`
  const cssNeedle = `landingCssGzipBytes:${CSS_SENTINEL}`
  if (
    !text.includes(jsNeedle) ||
    (cssBytes != null && !text.includes(cssNeedle))
  ) {
    throw new Error(`projects chunk has no bundle sentinel in ${name}`)
  }
  text = text.replaceAll(jsNeedle, `landingJsGzipBytes:${jsBytes}`)
  if (cssBytes != null) {
    text = text.replaceAll(cssNeedle, `landingCssGzipBytes:${cssBytes}`)
  }
  writeFileSync(file, text)
}

if (process.argv.includes('--bundle')) {
  const data = readSnapshot()
  const gzip = landingGzip(resolve(root, 'dist'))
  if (!data.software) data.software = {}
  data.software.bundle = {
    landingJsGzipBytes: gzip.landingJsGzipBytes,
    landingCssGzipBytes: gzip.landingCssGzipBytes,
  }
  patchBundle(gzip.landingJsGzipBytes, gzip.landingCssGzipBytes)
  writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`)
  console.log(
    `project metrics bundle js=${gzip.landingJsGzipBytes} css=${gzip.landingCssGzipBytes}`,
  )
  process.exit(0)
}

const previous = readSnapshot()
const out = {}

const dataRepo = process.env.DATA_REPO
if (!dataRepo) {
  if (previous.insurance) {
    out.insurance = previous.insurance
    console.warn(
      'insurance block: DATA_REPO unset, using the committed snapshot',
    )
  } else {
    console.warn('insurance block skipped: DATA_REPO unset and no snapshot')
  }
} else {
  try {
    out.insurance = insuranceFromPackage(dataRepo)
  } catch (error) {
    console.error('insurance block skipped:', error.message)
    if (previous.insurance) {
      out.insurance = previous.insurance
      console.warn('insurance block: kept the committed snapshot')
    }
  }
}

try {
  out.software = softwareBlock()
} catch (error) {
  console.error('software block skipped:', error.message)
  if (previous.software) {
    out.software = previous.software
    console.warn('software block: kept the committed snapshot')
  }
}

out.generatedAt = new Date().toISOString()
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`)
console.log(
  `project metrics insurance=${out.insurance ? 'yes' : 'no'} software=${out.software ? 'yes' : 'no'}`,
)
