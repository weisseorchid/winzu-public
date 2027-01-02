import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { landingGzip } from './landing-gzip.mjs'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const manifestPath = resolve(dist, '.vite/manifest.json')

const server = await import(
  pathToFileURL(resolve(root, 'build/ssr/entry-server.js')).href
)

server.assertHeadCopy()
server.assertContributorCopy()
const companies = JSON.parse(
  readFileSync(
    resolve(
      root,
      'node_modules/@winzu/insurance-product-data-spain/dist/companies.json',
    ),
    'utf8',
  ),
)
server.assertInsightFigures(companies)
assertRouting()

const template = readFileSync(resolve(dist, 'index.html'), 'utf8')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))

for (const target of server.publishTargets()) {
  if (target.kind === 'redirect') {
    writeDist(target.file, server.redirectDocument(target.target))
    continue
  }
  const rendered = await server.render(target.pathname)
  const page = composeDocument(template, manifest, rendered)
  writeDist(target.file, page)
}

writeDist('robots.txt', server.robotsTxt())
writeDist('sitemap.xml', server.sitemapXml())

const cname = readFileSync(resolve(dist, 'CNAME'), 'utf8').trim()
if (cname !== 'winzu.es') {
  throw new Error(`dist/CNAME is ${JSON.stringify(cname)}, expected winzu.es`)
}

rmSync(resolve(dist, '.vite'), { recursive: true, force: true })

verifyOutput()
reportLandingScript()

function composeDocument(shell, manifest, rendered) {
  let html = shell
  html = html.replace(/<html\s+lang="[^"]*"/, `<html lang="${rendered.lang}"`)
  html = html.replace(/\s*<title>[\s\S]*?<\/title>/, '')
  const assets = assetLinks(manifest, rendered.route)
  const head = [assets, rendered.headHtml].filter(Boolean).join('\n')
  html = html.replace(
    '</head>',
    `${head
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => `    ${line.trim()}`)
      .join('\n')}\n  </head>`,
  )
  const boot = JSON.stringify(rendered.boot).replaceAll('<', '\\u003c')
  const rootHtml = `<div id="root">${rendered.appHtml}</div>\n    <script type="application/json" id="winzu-boot">${boot}</script>`
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Client template is missing <div id="root"></div>')
  }
  html = html.replace('<div id="root"></div>', rootHtml)
  return html
}

function assetLinks(manifest, routeId) {
  const route = server.routes.find((entry) => entry.id === routeId)
  if (!route?.module) return ''
  const entry = findManifestEntry(manifest, route.module)
  if (!entry) {
    throw new Error(`Client manifest has no entry for ${route.module}`)
  }
  const links = []
  if (entry.file) {
    links.push(`<link rel="modulepreload" crossorigin href="/${entry.file}">`)
  }
  for (const file of entry.css ?? []) {
    links.push(`<link rel="stylesheet" crossorigin href="/${file}">`)
  }
  return links.join('\n    ')
}

function findManifestEntry(manifest, src) {
  if (manifest[src]) return manifest[src]
  return Object.values(manifest).find((entry) => entry.src === src) ?? null
}

function writeDist(file, contents) {
  const target = resolve(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, contents)
}

function assertRouting() {
  const cases = [
    ['/', 'home', '/', 'es'],
    ['/index.html', 'home', '/', 'es'],
    ['/en', 'home', '/en/', 'en'],
    ['/en/', 'home', '/en/', 'en'],
    ['/en/index.html', 'home', '/en/', 'en'],
    ['/data/insurance', 'insurers', '/data/insurance/', 'es'],
    ['/data/insurance/', 'insurers', '/data/insurance/', 'es'],
    ['/en/data/insurance', 'insurers', '/en/data/insurance/', 'en'],
    ['/en/data/insurance/', 'insurers', '/en/data/insurance/', 'en'],
    ['/insights', 'insights', '/insights/', 'es'],
    ['/insights/', 'insights', '/insights/', 'es'],
    ['/en/insights', 'insights', '/en/insights/', 'en'],
    ['/en/insights/', 'insights', '/en/insights/', 'en'],
    ['/projects', 'projects', '/projects/', 'es'],
    ['/projects/', 'projects', '/projects/', 'es'],
    ['/en/projects', 'projects', '/en/projects/', 'en'],
    ['/en/projects/', 'projects', '/en/projects/', 'en'],
    ['/about', 'projects', '/projects/', 'es'],
    ['/about/', 'projects', '/projects/', 'es'],
    ['/en/about', 'projects', '/en/projects/', 'en'],
    ['/en/about/', 'projects', '/en/projects/', 'en'],
    ['/legal', 'legal', '/legal/', 'es'],
    ['/legal/', 'legal', '/legal/', 'es'],
    ['/en/legal', 'legal', '/en/legal/', 'en'],
    ['/en/legal/', 'legal', '/en/legal/', 'en'],
    ['/privacy/', 'privacy', '/privacy/', 'es'],
    ['/en/privacy/', 'privacy', '/en/privacy/', 'en'],
    ['/terms/', 'terms', '/terms/', 'es'],
    ['/en/terms/', 'terms', '/en/terms/', 'en'],
    ['/studies', 'studies', '/studies/', 'es'],
    ['/studies/', 'studies', '/studies/', 'es'],
    ['/en/studies', 'studies', '/en/studies/', 'en'],
    ['/en/studies/', 'studies', '/en/studies/', 'en'],
    ['/studies/duals', 'duals', '/studies/duals/', 'es'],
    ['/studies/duals/', 'duals', '/studies/duals/', 'es'],
    ['/en/studies/duals', 'duals', '/en/studies/duals/', 'en'],
    ['/en/studies/duals/', 'duals', '/en/studies/duals/', 'en'],
    ['/studies/two-gestures', 'duals', '/studies/duals/', 'es'],
    ['/studies/two-gestures/', 'duals', '/studies/duals/', 'es'],
    ['/en/studies/two-gestures', 'duals', '/en/studies/duals/', 'en'],
    ['/en/studies/two-gestures/', 'duals', '/en/studies/duals/', 'en'],
    ['/studies/tidal', 'tidal', '/studies/tidal/', 'es'],
    ['/studies/tidal/', 'tidal', '/studies/tidal/', 'es'],
    ['/en/studies/tidal', 'tidal', '/en/studies/tidal/', 'en'],
    ['/en/studies/tidal/', 'tidal', '/en/studies/tidal/', 'en'],
    ['/studies/umbra', 'umbra', '/studies/umbra/', 'es'],
    ['/studies/umbra/', 'umbra', '/studies/umbra/', 'es'],
    ['/en/studies/umbra', 'umbra', '/en/studies/umbra/', 'en'],
    ['/en/studies/umbra/', 'umbra', '/en/studies/umbra/', 'en'],
    ['/studies/fracture', 'fracture', '/studies/fracture/', 'es'],
    ['/studies/fracture/', 'fracture', '/studies/fracture/', 'es'],
    ['/en/studies/fracture', 'fracture', '/en/studies/fracture/', 'en'],
    ['/en/studies/fracture/', 'fracture', '/en/studies/fracture/', 'en'],
    ['/studies/apocalypse', 'apocalypse', '/studies/apocalypse/', 'es'],
    ['/studies/apocalypse/', 'apocalypse', '/studies/apocalypse/', 'es'],
    ['/en/studies/apocalypse', 'apocalypse', '/en/studies/apocalypse/', 'en'],
    ['/en/studies/apocalypse/', 'apocalypse', '/en/studies/apocalypse/', 'en'],
    ['/data', 'insights', '/insights/', 'es'],
    ['/data/', 'insights', '/insights/', 'es'],
    ['/en/data', 'insights', '/en/insights/', 'en'],
    ['/en/data/', 'insights', '/en/insights/', 'en'],
    ['/datos', 'insurers', '/data/insurance/', 'es'],
    ['/datos/', 'insurers', '/data/insurance/', 'es'],
    ['/datos/seguros', 'insurers', '/data/insurance/', 'es'],
    ['/datos/seguros/', 'insurers', '/data/insurance/', 'es'],
    ['/missing', 'not-found', null, 'es'],
    ['/en/missing', 'not-found', null, 'en'],
    ['/enterprise/', 'not-found', null, 'es'],
  ]
  for (const [pathname, id, canonical, locale] of cases) {
    const location = server.readLocation(pathname)
    const got = [
      server.resolveRoute(pathname),
      server.canonicalPathname(pathname),
      location.locale,
    ]
    const expected = [id, canonical, locale]
    if (got.some((value, index) => value !== expected[index])) {
      throw new Error(
        `${pathname} resolved to ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`,
      )
    }
  }
}

function verifyOutput() {
  const htmlFiles = []
  for (const target of server.publishTargets()) {
    const file = resolve(dist, target.file)
    const html = readFileSync(file, 'utf8')
    htmlFiles.push(target.file)
    if (target.kind === 'redirect') {
      const english = target.target.startsWith('/en/')
      assertIncludes(target.file, html, `lang="${english ? 'en' : 'es'}"`)
      assertIncludes(target.file, html, 'rel="canonical"')
      assertIncludes(
        target.file,
        html,
        `https://winzu.es${target.target === '/' ? '' : target.target}`,
      )
      assertIncludes(target.file, html, 'content="noindex"')
      assertIncludes(target.file, html, 'http-equiv="refresh"')
      assertIncludes(target.file, html, 'location.replace(')
      assertIncludes(
        target.file,
        html,
        english ? 'Redirecting to…' : 'Redirigiendo a…',
      )
      assertIncludes(
        target.file,
        html,
        redirectLinkText(target.target, english),
      )
      assertIncludes(target.file, html, `content="0;url=${target.target}"`)
      if (html.includes('id="root"') || html.includes('id="winzu-boot"')) {
        throw new Error(
          `${target.file} should be a static redirect, not the app`,
        )
      }
      continue
    }

    const head = server.describeHead(
      target.file === '404.html' ? 'not-found' : routeIdFor(target.pathname),
      target.locale,
    )
    assertIncludes(target.file, html, `<html lang="${target.locale}"`)
    assertIncludes(target.file, html, `<title>${head.title}</title>`)
    assertIncludes(target.file, html, 'name="description"')
    assertIncludes(target.file, html, 'name="theme-color" content="#F6F3EC"')
    assertIncludes(target.file, html, 'name="twitter:card" content="summary"')
    assertIncludes(
      target.file,
      html,
      'property="og:site_name" content="winzu projects"',
    )
    assertIncludes(target.file, html, 'id="winzu-boot"')
    assertIncludes(target.file, html, 'class="app"')
    assertNoBrandSuffix(target.file, html)
    if (html.includes('route-fallback')) {
      throw new Error(`${target.file} still has the lazy route fallback`)
    }
    if (target.file === '404.html') {
      assertIncludes(target.file, html, 'content="noindex"')
      assertIncludes(target.file, html, 'Esta página no existe.')
      assertIncludes(target.file, html, 'not-found__title')
      if (html.includes('rel="canonical"')) {
        throw new Error('404.html must not declare a canonical URL')
      }
      assertLangLink(target.file, html, '/en/', 'en')
      continue
    }
    assertIncludes(target.file, html, 'rel="canonical"')
    assertIncludes(target.file, html, `hreflang="es"`)
    assertIncludes(target.file, html, `hreflang="en"`)
    assertIncludes(target.file, html, `hreflang="x-default"`)
    if (target.pathname === '/' || target.pathname === '/en/') {
      assertIncludes(target.file, html, 'class="duals"')
      assertIncludes(target.file, html, 'class="duals__canvas"')
      assertIncludes(target.file, html, 'aria-hidden="true"')
      assertIncludes(target.file, html, 'id="page-title"')
      assertIncludes(target.file, html, 'class="sr-only"')
      assertIncludes(target.file, html, 'class="winzu-logo')
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? '¿Qué muestran los registros públicos?'
          : 'What do public records show?',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'Un laboratorio abierto de datos públicos.'
          : 'An open lab for public data.',
      )
      if (
        html.includes('lighthouse-animation') ||
        html.includes('ul class="insights"')
      ) {
        throw new Error(`${target.file} still has the previous home layout`)
      }
      if (html.includes('href="#"')) {
        throw new Error(`${target.file} contains an empty hash link`)
      }
      assertLangLink(
        target.file,
        html,
        target.locale === 'es' ? '/en/' : '/',
        target.locale === 'es' ? 'en' : 'es',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'aria-label="Cambiar a inglés"'
          : 'aria-label="Switch to Spanish"',
      )
    }
    if (target.pathname.includes('/data/insurance/')) {
      assertIncludes(target.file, html, 'insurers__title')
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'Seguros en España · winzu projects'
          : 'Insurance in Spain · winzu projects',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? '>Seguros en España</h1>'
          : '>Insurance in Spain</h1>',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? '"name":"Seguros en España"'
          : '"name":"Insurance in Spain"',
      )
      assertIncludes(target.file, html, '"@type":"Dataset"')
      assertIncludes(target.file, html, '"creditText":"DGSFP"')
      assertIncludes(
        target.file,
        html,
        '"license":"https://www.apache.org/licenses/LICENSE-2.0"',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? 'href="/insights/"' : 'href="/en/insights/"',
      )
      assertIncludes(
        target.file,
        html,
        'https://github.com/weisseorchid/insurance-product-data-spain',
      )
    }
    if (
      target.pathname === '/projects/' ||
      target.pathname === '/en/projects/'
    ) {
      assertProjects(target.file, html, target.locale)
    }
    if (target.pathname === '/studies/' || target.pathname === '/en/studies/') {
      assertStudies(target.file, html, target.locale)
    }
    if (
      target.pathname === '/studies/duals/' ||
      target.pathname === '/en/studies/duals/'
    ) {
      assertDualsStudy(target.file, html, target.locale)
    }
    if (
      target.pathname === '/studies/tidal/' ||
      target.pathname === '/en/studies/tidal/'
    ) {
      assertTidalStudy(target.file, html, target.locale)
    }
    if (
      target.pathname === '/studies/umbra/' ||
      target.pathname === '/en/studies/umbra/'
    ) {
      assertUmbraStudy(target.file, html, target.locale)
    }
    if (
      target.pathname === '/studies/fracture/' ||
      target.pathname === '/en/studies/fracture/'
    ) {
      assertFractureStudy(target.file, html, target.locale)
    }
    if (
      target.pathname === '/studies/apocalypse/' ||
      target.pathname === '/en/studies/apocalypse/'
    ) {
      assertApocalypseStudy(target.file, html, target.locale)
    }
    if (target.pathname === '/legal/' || target.pathname === '/en/legal/') {
      assertIncludes(target.file, html, 'legal-hub')
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? '>Aviso legal</h1>' : '>Legal</h1>',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? 'href="/privacy/"' : 'href="/en/privacy/"',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? 'href="/terms/"' : 'href="/en/terms/"',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? 'Gestionar cookies' : 'Manage cookies',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es' ? 'href="/legal/"' : 'href="/en/legal/"',
      )
      assertLangLink(
        target.file,
        html,
        target.locale === 'es' ? '/en/legal/' : '/legal/',
        target.locale === 'es' ? 'en' : 'es',
      )
    }
    if (target.pathname === '/privacy/' || target.pathname === '/en/privacy/') {
      assertIncludes(target.file, html, 'legal-body')
    }
    if (target.pathname === '/terms/' || target.pathname === '/en/terms/') {
      assertIncludes(target.file, html, 'legal-body')
    }
    if (
      target.pathname === '/insights/' ||
      target.pathname === '/en/insights/'
    ) {
      assertIncludes(target.file, html, 'ul class="insights"')
    }
    if (html.includes('href="#"')) {
      throw new Error(`${target.file} contains an empty hash link`)
    }
    if (target.pathname === '/' || target.pathname === '/en/') {
      if (html.includes('"license":')) {
        throw new Error(`${target.file} must not declare a site license`)
      }
    }
    if (target.pathname === '/' || target.pathname === '/en/') {
      assertIncludes(target.file, html, '"@type":"WebSite"')
    }
  }

  const robots = readFileSync(resolve(dist, 'robots.txt'), 'utf8')
  assertIncludes('robots.txt', robots, 'User-agent: *')
  assertIncludes('robots.txt', robots, 'Allow: /')
  assertIncludes('robots.txt', robots, 'Sitemap: https://winzu.es/sitemap.xml')

  const sitemap = readFileSync(resolve(dist, 'sitemap.xml'), 'utf8')
  for (const route of server.routes) {
    if (!route.path || route.head.noindex || !route.lastmod) continue
    for (const locale of ['es', 'en']) {
      const path = route.path[locale]
      const url = path === '/' ? 'https://winzu.es/' : `https://winzu.es${path}`
      assertIncludes('sitemap.xml', sitemap, `<loc>${url}</loc>`)
      assertIncludes(
        'sitemap.xml',
        sitemap,
        `<lastmod>${route.lastmod}</lastmod>`,
      )
      assertIncludes(
        'sitemap.xml',
        sitemap,
        `hreflang="x-default" href="https://winzu.es${route.path.es === '/' ? '/' : route.path.es}"`,
      )
    }
  }
  if (
    sitemap.includes('/datos/') ||
    sitemap.includes('/data/</loc>') ||
    sitemap.includes('/about/')
  ) {
    throw new Error('sitemap includes a non-indexable URL')
  }
  console.log('prerendered html:')
  for (const file of htmlFiles) console.log(`  ${file}`)
  assertNoRemoteAvatars()
}

function redirectLinkText(target, english) {
  if (target === '/insights/' || target === '/en/insights/') {
    return english ? 'Go to insights' : 'Ir a insights'
  }
  if (target === '/projects/' || target === '/en/projects/') {
    return english ? 'Go to projects' : 'Ir a proyectos'
  }
  if (target === '/studies/duals/' || target === '/en/studies/duals/') {
    return english ? 'Go to DUALS' : 'Ir a DUALS'
  }
  return english ? 'Go to insurance data' : 'Ir a datos de seguros'
}

function assertProjects(file, html, locale) {
  const snapshot = JSON.parse(
    readFileSync(resolve(root, 'src/content/contributors.json'), 'utf8'),
  )
  if (!snapshot || !Array.isArray(snapshot.repos)) {
    throw new Error('contributor snapshot has no repos')
  }
  const start = html.indexOf('<article class="shell pj-page"')
  const end = html.indexOf('</main>')
  if (start < 0 || end < start)
    throw new Error(`${file} is missing the projects page`)
  const page = html.slice(start, end)
  if (page.includes('target="_blank"')) {
    throw new Error(`${file} projects page opens a new tab`)
  }
  if (page.includes('Cargando') || page.includes('Loading…')) {
    throw new Error(`${file} shows the lazy route fallback`)
  }
  if (
    page.includes('51 %') ||
    page.includes('de las 1.068 aseguradoras activas vienen')
  ) {
    throw new Error(`${file} still shows the home insight figure`)
  }
  assertIncludes(file, html, 'rel="modulepreload"')
  assertIncludes(file, html, 'id="contribute"')
  assertIncludes(file, html, 'class="pj-list"')
  const contributeAt = page.indexOf('id="contribute"')
  const listAt = page.indexOf('class="pj-list"')
  if (contributeAt < 0 || listAt < 0 || contributeAt > listAt) {
    throw new Error(
      `${file} contribute section should come before the project list`,
    )
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? '>Proyectos</h1>' : '>Projects</h1>',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? '¿Tienes algo que aportar?' : 'Got something to bring?',
  )
  assertIncludes(file, html, locale === 'es' ? '>Datos<' : '>Data<')
  assertIncludes(file, html, '>Software<')
  assertIncludes(file, html, locale === 'es' ? '>Colabora' : '>Contribute')
  assertIncludes(
    file,
    html,
    'href="https://github.com/weisseorchid/winzu-public/blob/main/CONTRIBUTING.md"',
  )
  if (
    page.includes('Propón un análisis') ||
    page.includes('Propose an analysis') ||
    page.includes('Comparte un conjunto de datos') ||
    page.includes('Share a dataset') ||
    page.includes('Mejora esta web') ||
    page.includes('Improve this site') ||
    page.includes('/issues/new')
  ) {
    throw new Error(`${file} still has the old contribute issue links`)
  }
  if (
    page.includes('>Colaboradores<') ||
    page.includes('>Contributors<') ||
    page.includes('Ver los datos') ||
    page.includes('See the data') ||
    page.includes('Ver estudios') ||
    page.includes('See the studies')
  ) {
    throw new Error(`${file} still shows the old project card links`)
  }
  assertIncludes(file, html, locale === 'es' ? '>Ver más<' : '>See more<')
  assertIncludes(file, html, 'class="btn btn--outline pj-more"')
  assertIncludes(file, html, 'class="pj-code__icon"')
  assertIncludes(
    file,
    html,
    'href="https://github.com/weisseorchid/insurance-product-data-spain/graphs/contributors"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Colaboradores de insurance-product-data-spain en GitHub'
      : 'Contributors to insurance-product-data-spain on GitHub',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/data/insurance/"' : 'href="/en/data/insurance/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Datos públicos sobre el mercado de seguros en España.'
      : 'Public data on the insurance market in Spain.',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Piezas visuales y estudios interactivos en código.'
      : 'Abstract visual pieces and interactive code studies.',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/projects/"' : 'href="/en/projects/"',
  )
  assertIncludes(file, html, 'aria-current="page"')
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/projects/' : '/projects/',
    locale === 'es' ? 'en' : 'es',
  )
  if (
    page.includes('Una pregunta que los datos puedan responder.') ||
    page.includes('A question the data can answer.') ||
    page.includes('El código es público.') ||
    page.includes('The code is public.')
  ) {
    throw new Error(`${file} still has the old contribute descriptions`)
  }
  if (
    html.includes('static frontend for winzu') ||
    html.includes(
      'This repo aims to provide a reliable and public source of information of the insurance policy market in Spain.',
    )
  ) {
    throw new Error(`${file} is showing the GitHub description`)
  }
  const metrics = JSON.parse(
    readFileSync(resolve(root, 'src/content/project-metrics.json'), 'utf8'),
  )
  if (metrics.insurance?.coveragePct != null) {
    assertIncludes(file, html, 'pj-stat--main')
    assertIncludes(
      file,
      html,
      locale === 'es' ? 'productos analizados' : 'analysed products',
    )
  }
  if (metrics.insurance) {
    if ((metrics.insurance.history?.length ?? 0) < 3) {
      throw new Error(
        `${file} insurance history is missing from project metrics`,
      )
    }
    assertIncludes(
      file,
      html,
      locale === 'es' ? 'Aseguradoras con productos' : 'Insurers with products',
    )
  }
  if (
    page.includes('líneas de código') ||
    page.includes('lines of code') ||
    page.includes('Commits por semana') ||
    page.includes('Commits per week')
  ) {
    throw new Error(`${file} still shows software repository metrics`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'estudios publicados' : 'published studies',
  )
  assertIncludes(file, html, 'class="pj-studies"')
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/umbra/"' : 'href="/en/studies/umbra/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'href="/studies/fracture/"'
      : 'href="/en/studies/fracture/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'href="/studies/apocalypse/"'
      : 'href="/en/studies/apocalypse/"',
  )
  if (metrics.software?.bundle?.landingJsGzipBytes != null) {
    assertIncludes(
      file,
      html,
      locale === 'es' ? 'JS inicial (gzip)' : 'initial JS (gzip)',
    )
  }
  assertIncludes(file, html, 'class="pj__kicker"')
  assertIncludes(file, html, 'class="pj__type"')
  if (page.includes('class="pj-asof"') === false) {
    throw new Error(`${file} is missing the card date badge`)
  }
  if (metrics.insurance?.asOf || metrics.software?.asOf) {
    assertIncludes(file, html, locale === 'es' ? 'Datos a ' : 'Data as of ')
  }
  for (const fig of page.split('class="pj__fig"').slice(1)) {
    const block = fig.split('</article>')[0] ?? fig
    if (
      block.includes('pj-asof') ||
      block.includes('Datos a ') ||
      block.includes('Data as of ')
    ) {
      throw new Error(`${file} still shows the date under the metrics column`)
    }
  }
  for (const repo of snapshot.repos) {
    for (const person of repo.contributors) {
      assertIncludes(file, html, `src="/contributors/${person.avatar}"`)
      readFileSync(resolve(dist, `contributors/${person.avatar}`))
    }
  }
}

function assertStudies(file, html, locale) {
  assertIncludes(file, html, 'class="studies-list"')
  assertIncludes(
    file,
    html,
    locale === 'es' ? '>Estudios</h1>' : '>Studies</h1>',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Estudio Nº 001' : 'Study Nº 001',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Estudio Nº 002' : 'Study Nº 002',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Estudio Nº 003' : 'Study Nº 003',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Estudio Nº 004' : 'Study Nº 004',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Estudio Nº 005' : 'Study Nº 005',
  )
  assertIncludes(file, html, '>DUALS<')
  assertIncludes(file, html, '>TIDAL<')
  assertIncludes(file, html, '>UMBRA<')
  assertIncludes(file, html, '>FRACTURE<')
  assertIncludes(file, html, '>APOCALYPSE<')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'La danza de la luz y la sombra'
      : 'The dance of light and shadow',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Un cristal se rompe al tocarlo y luego se recompone.'
      : 'A pane of glass breaks at a touch and then mends.',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Secuencias de ceros y unos se copian hasta saturar el lienzo.'
      : 'Sequences of zeros and ones copy until the canvas is saturated.',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/duals/"' : 'href="/en/studies/duals/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/tidal/"' : 'href="/en/studies/tidal/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/umbra/"' : 'href="/en/studies/umbra/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'href="/studies/fracture/"'
      : 'href="/en/studies/fracture/"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'href="/studies/apocalypse/"'
      : 'href="/en/studies/apocalypse/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/' : '/studies/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertDualsStudy(file, html, locale) {
  assertIncludes(file, html, 'class="study-view"')
  assertIncludes(file, html, 'class="duals"')
  assertIncludes(file, html, 'class="duals__canvas"')
  assertIncludes(file, html, 'DUALS, 2026')
  assertIncludes(file, html, 'class="study-poem"')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'aria-label="Sobre la obra"'
      : 'aria-label="About the work"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'El caos busca el orden,' : 'Chaos craves for order,',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Del alma del hombre' : 'Of the soul of men',
  )
  assertIncludes(file, html, locale === 'es' ? 'Cómo funciona' : 'How it works')
  assertIncludes(file, html, 'steerBrush')
  assertIncludes(file, html, '<math')
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Cerdas con inercia' : 'Bristles with inertia',
  )
  assertIncludes(
    file,
    html,
    'https://github.com/weisseorchid/winzu-public/blob/main/src/studies/duals/engine.ts#L',
  )
  assertIncludes(file, html, '<details class="study-notes__code">')
  if (html.includes('class="study-notes__label"')) {
    throw new Error(`${file} still shows the about label on the DUALS poem`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/duals/' : '/studies/duals/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertUmbraStudy(file, html, locale) {
  assertIncludes(file, html, 'class="study-view"')
  assertIncludes(file, html, 'class="umbra-field"')
  assertIncludes(file, html, 'class="umbra-field__canvas"')
  assertIncludes(file, html, 'UMBRA, 2026')
  assertIncludes(file, html, 'class="study-poem"')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'aria-label="Sobre la obra"'
      : 'aria-label="About the work"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'La sombra busca a la luz,' : 'Shadow seeks the light,',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Y vuelven a ser dos' : 'And become two again',
  )
  assertIncludes(file, html, locale === 'es' ? 'Cómo funciona' : 'How it works')
  assertIncludes(file, html, 'orbitPoint')
  assertIncludes(file, html, 'applyCoverage')
  assertIncludes(
    file,
    html,
    'https://github.com/weisseorchid/winzu-public/blob/main/src/studies/umbra/engine.ts#L',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'aria-label="Sonido"' : 'aria-label="Sound"',
  )
  assertIncludes(file, html, 'aria-pressed="false"')
  if (html.includes('class="study-notes__label"')) {
    throw new Error(`${file} still shows the about label on the UMBRA poem`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/umbra/' : '/studies/umbra/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertFractureStudy(file, html, locale) {
  assertIncludes(file, html, 'class="study-view"')
  assertIncludes(file, html, 'class="fracture-field"')
  assertIncludes(file, html, 'class="fracture-field__canvas"')
  assertIncludes(file, html, 'FRACTURE, 2026')
  assertIncludes(file, html, 'class="study-poem"')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'aria-label="Sobre la obra"'
      : 'aria-label="About the work"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'La tensión busca el toque,' : 'Tension seeks the touch,',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'De un golpe que sana' : 'Of a blow that heals',
  )
  assertIncludes(file, html, locale === 'es' ? 'Cómo funciona' : 'How it works')
  assertIncludes(file, html, 'accumulateStress')
  assertIncludes(file, html, 'hitsCrack')
  assertIncludes(file, html, '<math')
  assertIncludes(
    file,
    html,
    'https://github.com/weisseorchid/winzu-public/blob/main/src/studies/fracture/engine.ts#L',
  )
  if (html.includes('class="study-notes__label"')) {
    throw new Error(`${file} still shows the about label on the FRACTURE poem`)
  }
  if (
    html.includes('aria-label="Sonido"') ||
    html.includes('aria-label="Sound"')
  ) {
    throw new Error(`${file} should not expose a sound control`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/fracture/' : '/studies/fracture/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertApocalypseStudy(file, html, locale) {
  assertIncludes(file, html, 'class="study-view"')
  assertIncludes(file, html, 'class="apocalypse-field"')
  assertIncludes(file, html, 'class="apocalypse-field__canvas"')
  assertIncludes(file, html, 'APOCALYPSE, 2026')
  assertIncludes(file, html, 'class="study-poem"')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'aria-label="Sobre la obra"'
      : 'aria-label="About the work"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'El todo busca la nada,' : 'The whole seeks nothing,',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Del fin que se repite' : 'Of an end that repeats',
  )
  assertIncludes(file, html, locale === 'es' ? 'Cómo funciona' : 'How it works')
  assertIncludes(file, html, 'replicaOffset')
  assertIncludes(file, html, 'saturationReady')
  assertIncludes(file, html, 'fieldEntropy')
  assertIncludes(file, html, '<math')
  assertIncludes(
    file,
    html,
    'https://github.com/weisseorchid/winzu-public/blob/main/src/studies/apocalypse/engine.ts#L',
  )
  if (html.includes('class="study-notes__label"')) {
    throw new Error(
      `${file} still shows the about label on the APOCALYPSE poem`,
    )
  }
  if (
    html.includes('aria-label="Sonido"') ||
    html.includes('aria-label="Sound"')
  ) {
    throw new Error(`${file} should not expose a sound control`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/apocalypse/' : '/studies/apocalypse/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertTidalStudy(file, html, locale) {
  assertIncludes(file, html, 'class="study-view"')
  assertIncludes(file, html, 'class="tidal-field"')
  assertIncludes(file, html, 'class="tidal-field__canvas"')
  assertIncludes(file, html, 'TIDAL, 2026')
  assertIncludes(file, html, 'class="study-poem"')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'aria-label="Sobre la obra"'
      : 'aria-label="About the work"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'La recta sueña con curvarse,'
      : 'The straight line longs to bend,',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'De un mar sin orillas' : 'Of a shoreless sea',
  )
  assertIncludes(file, html, locale === 'es' ? 'Cómo funciona' : 'How it works')
  assertIncludes(file, html, 'surfaceZ')
  assertIncludes(
    file,
    html,
    'https://github.com/weisseorchid/winzu-public/blob/main/src/studies/tidal/engine.ts#L',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'aria-label="Estructural"' : 'aria-label="Structural"',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'aria-label="Fluido"' : 'aria-label="Fluid"',
  )
  if (html.includes('class="study-notes__label"')) {
    throw new Error(`${file} still shows the about label on the TIDAL poem`)
  }
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'href="/studies/"' : 'href="/en/studies/"',
  )
  assertLangLink(
    file,
    html,
    locale === 'es' ? '/en/studies/tidal/' : '/studies/tidal/',
    locale === 'es' ? 'en' : 'es',
  )
}

function assertNoRemoteAvatars() {
  const banned = 'avatars.githubusercontent.com'
  for (const file of walkDist(dist)) {
    if (!/\.(html|js|css)$/.test(file)) continue
    const text = readFileSync(file, 'utf8')
    if (text.includes(banned)) {
      throw new Error(`${relative(dist, file)} references ${banned}`)
    }
  }
}

function walkDist(dir) {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name)
    if (entry.isDirectory()) files.push(...walkDist(path))
    else files.push(path)
  }
  return files
}

function routeIdFor(pathname) {
  const id = server.resolveRoute(pathname)
  if (id === 'not-found')
    throw new Error(`Expected a public route for ${pathname}`)
  return id
}

function assertNoBrandSuffix(file, html) {
  for (const match of html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)) {
    const text = match[1].replace(/<[^>]+>/g, '')
    if (text.includes('winzu projects')) {
      throw new Error(`${file} h1 contains the title suffix`)
    }
  }
  for (const match of html.matchAll(
    /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    const data = JSON.parse(match[1])
    if (data['@type'] === 'WebSite') continue
    if (typeof data.name === 'string' && data.name.includes('winzu projects')) {
      throw new Error(`${file} JSON-LD name contains the title suffix`)
    }
  }
}

function assertIncludes(file, html, needle) {
  if (!html.includes(needle)) {
    throw new Error(`${file} is missing ${JSON.stringify(needle)}`)
  }
}

function assertLangLink(file, html, href, hreflang) {
  const tag = html.match(/<a class="lang[^"]*"[\s\S]*?>/)
  if (!tag) throw new Error(`${file} is missing the language link`)
  if (!tag[0].includes(`href="${href}"`)) {
    throw new Error(`${file} language link should point at ${href}`)
  }
  const langAttr = tag[0].includes(`hreflang="${hreflang}"`)
    ? `hreflang="${hreflang}"`
    : tag[0].includes(`hrefLang="${hreflang}"`)
      ? `hrefLang="${hreflang}"`
      : ''
  if (!langAttr) {
    throw new Error(`${file} language link should use hreflang ${hreflang}`)
  }
}

function reportLandingScript() {
  const gzip = landingGzip(dist)
  console.log(
    `landing script dist${gzip.jsPath} gzip ${gzip.landingJsGzipBytes} bytes`,
  )
  const metrics = JSON.parse(
    readFileSync(resolve(root, 'src/content/project-metrics.json'), 'utf8'),
  )
  const recorded = metrics.software?.bundle
  if (!recorded) return
  if (recorded.landingJsGzipBytes !== gzip.landingJsGzipBytes) {
    throw new Error(
      `landing script gzip is ${gzip.landingJsGzipBytes}, metrics recorded ${recorded.landingJsGzipBytes}`,
    )
  }
  if (
    recorded.landingCssGzipBytes != null &&
    recorded.landingCssGzipBytes !== gzip.landingCssGzipBytes
  ) {
    throw new Error(
      `landing css gzip is ${gzip.landingCssGzipBytes}, metrics recorded ${recorded.landingCssGzipBytes}`,
    )
  }
}
