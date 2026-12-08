import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'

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
  if (rendered.route !== 'home') {
    html = html.replace(
      /\s*<link\s+rel="preload"\s+as="image"[\s\S]*?\/>\s*/i,
      '\n    ',
    )
  }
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
    ['/about', 'about', '/about/', 'es'],
    ['/about/', 'about', '/about/', 'es'],
    ['/en/about', 'about', '/en/about/', 'en'],
    ['/en/about/', 'about', '/en/about/', 'en'],
    ['/privacy/', 'privacy', '/privacy/', 'es'],
    ['/en/privacy/', 'privacy', '/en/privacy/', 'en'],
    ['/terms/', 'terms', '/terms/', 'es'],
    ['/en/terms/', 'terms', '/en/terms/', 'en'],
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
      const insightsTarget =
        target.target === '/insights/' || target.target === '/en/insights/'
      assertIncludes(
        target.file,
        html,
        insightsTarget
          ? english
            ? 'Go to insights'
            : 'Ir a insights'
          : english
            ? 'Go to insurance data'
            : 'Ir a datos de seguros',
      )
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
      assertIncludes(target.file, html, 'lighthouse-animation')
      assertIncludes(target.file, html, '>winzu projects<')
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'Un laboratorio abierto de datos públicos.'
          : 'An open lab for public data.',
      )
      assertIncludes(target.file, html, 'ul class="insights"')
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'de las 1.068 aseguradoras activas vienen de solo cuatro países.'
          : 'of the 1,068 active insurers come from just four countries.',
      )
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
          ? ', idioma español. Cambiar a <span lang="en">English</span>'
          : ', English. Switch to <span lang="es">Español</span>',
      )
      assertIncludes(
        target.file,
        html,
        target.locale === 'es'
          ? 'class="lang__code">ES<'
          : 'class="lang__code">EN<',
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
    if (target.pathname === '/about/' || target.pathname === '/en/about/') {
      assertIncludes(target.file, html, 'id="contribute"')
      assertAboutContributors(target.file, html, target.locale)
    }
    if (target.pathname === '/privacy/' || target.pathname === '/en/privacy/') {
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
  if (sitemap.includes('/datos/') || sitemap.includes('/data/</loc>')) {
    throw new Error('sitemap includes a non-indexable URL')
  }
  console.log('prerendered html:')
  for (const file of htmlFiles) console.log(`  ${file}`)
  assertNoRemoteAvatars()
}

function assertAboutContributors(file, html, locale) {
  const snapshot = JSON.parse(
    readFileSync(resolve(root, 'src/content/contributors.json'), 'utf8'),
  )
  if (!snapshot || !Array.isArray(snapshot.repos)) {
    throw new Error('contributor snapshot has no repos')
  }
  const article = html.match(/<article class="shell about">[\s\S]*?<\/article>/)
  if (!article) throw new Error(`${file} is missing the about article`)
  if (article[0].includes('target="_blank"')) {
    throw new Error(`${file} about article opens a new tab`)
  }
  if (
    article[0].includes('Quién hace winzu') ||
    article[0].includes('Who makes winzu')
  ) {
    throw new Error(`${file} still has the people heading`)
  }
  assertIncludes(file, html, 'id="contribute"')
  assertIncludes(file, html, locale === 'es' ? 'Proyectos' : 'Projects')
  assertIncludes(
    file,
    html,
    locale === 'es'
      ? 'Proyectos con datos públicos. Cualquiera puede aportar.'
      : 'Public-data projects. Anyone can contribute.',
  )
  assertIncludes(file, html, locale === 'es' ? '>Datos<' : '>Data<')
  assertIncludes(file, html, '>Software<')
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'Mejora esta web' : 'Improve this site',
  )
  assertIncludes(
    file,
    html,
    locale === 'es' ? 'El código es público.' : 'The code is public.',
  )
  assertIncludes(
    file,
    html,
    'href="https://github.com/weisseorchid/insurance-product-data-spain/issues/new"',
  )
  assertIncludes(
    file,
    html,
    'href="https://github.com/weisseorchid/winzu-public/issues/new"',
  )
  assertIncludes(
    file,
    html,
    'href="https://github.com/weisseorchid/insurance-product-data-spain/graphs/contributors"',
  )
  assertIncludes(file, html, '(GitHub)')
  const peopleLabel =
    locale === 'es'
      ? 'Colaboradores de insurance-product-data-spain'
      : 'Contributors to insurance-product-data-spain'
  assertIncludes(file, html, peopleLabel)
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
    locale === 'es' ? 'El código de esta web.' : 'The code behind this site.',
  )
  if (
    html.includes('static frontend for winzu') ||
    html.includes(
      'This repo aims to provide a reliable and public source of information of the insurance policy market in Spain.',
    )
  ) {
    throw new Error(`${file} is showing the GitHub description`)
  }
  for (const repo of snapshot.repos) {
    for (const person of repo.contributors) {
      const label =
        locale === 'es'
          ? `${person.name} en GitHub`
          : `${person.name} on GitHub`
      assertIncludes(file, html, label)
      assertIncludes(file, html, `src="/contributors/${person.avatar}"`)
      assertIncludes(file, html, `href="https://github.com/${person.login}"`)
      readFileSync(resolve(dist, `contributors/${person.avatar}`))
    }
  }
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
  const tag = html.match(/<a class="lang"[\s\S]*?>/)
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
  const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
  const match = html.match(/src="(\/assets\/index-[^"]+\.js)"/)
  if (!match) throw new Error('dist/index.html has no landing script')
  const file = resolve(dist, match[1].slice(1))
  const gzip = gzipSync(readFileSync(file)).length
  const fromRoot = relative(root, file)
  console.log(`landing script ${fromRoot} gzip ${gzip} bytes`)
}
