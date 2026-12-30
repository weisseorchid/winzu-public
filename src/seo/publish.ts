import { redirects, routes, type Locale } from '../routes/manifest'
import { localeFromPathname } from '../routing/route'
import { absoluteUrl, SITE_ORIGIN } from './url'

export type AppTarget = {
  kind: 'app'
  file: string
  pathname: string
  locale: Locale
}

export type RedirectTarget = {
  kind: 'redirect'
  file: string
  pathname: string
  target: string
}

export type PublishTarget = AppTarget | RedirectTarget

export function htmlFileForPath(pathname: string): string {
  if (pathname === '/') return 'index.html'
  const trimmed = pathname.replace(/^\//, '').replace(/\/$/, '')
  return `${trimmed}/index.html`
}

/** App pages, the 404 shell, and redirect stubs. Sitemap inputs are separate. */
export function publishTargets(): PublishTarget[] {
  const targets: PublishTarget[] = []
  for (const route of routes) {
    if (!route.path) continue
    for (const locale of ['es', 'en'] as const) {
      const pathname = route.path[locale]
      targets.push({
        kind: 'app',
        file: htmlFileForPath(pathname),
        pathname,
        locale,
      })
    }
  }
  targets.push({
    kind: 'app',
    file: '404.html',
    pathname: '/404.html',
    locale: 'es',
  })
  for (const redirect of redirects) {
    targets.push({
      kind: 'redirect',
      file: htmlFileForPath(redirect.from),
      pathname: redirect.from,
      target: redirect.to,
    })
  }
  return targets
}

export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`
}

export function sitemapXml(): string {
  const urls = routes.flatMap((route) => {
    if (!route.path || route.head.noindex) return []
    return (['es', 'en'] as const).map((locale) => {
      const path = route.path
      if (!path || !route.lastmod) return ''
      return urlEntry(
        absoluteUrl(path[locale]),
        path.es,
        path.en,
        route.lastmod,
      )
    })
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`
}

function urlEntry(
  loc: string,
  esPath: string,
  enPath: string,
  lastmod: string,
): string {
  const es = absoluteUrl(esPath)
  const en = absoluteUrl(enPath)
  return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <xhtml:link rel="alternate" hreflang="es" href="${escapeXml(es)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(en)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(es)}"/>
  </url>`
}

const REDIRECT_LINE = {
  es: 'Redirigiendo a…',
  en: 'Redirecting to…',
} as const

function redirectLink(target: string, locale: Locale): string {
  if (target === '/insights/' || target === '/en/insights/') {
    return locale === 'es' ? 'Ir a insights' : 'Go to insights'
  }
  if (target === '/projects/' || target === '/en/projects/') {
    return locale === 'es' ? 'Ir a proyectos' : 'Go to projects'
  }
  if (target === '/studies/duals/' || target === '/en/studies/duals/') {
    return locale === 'es' ? 'Ir a DUALS' : 'Go to DUALS'
  }
  return locale === 'es' ? 'Ir a datos de seguros' : 'Go to insurance data'
}

export function redirectDocument(target: string): string {
  const locale = localeFromPathname(target)
  const route = routes.find(
    (entry) => entry.path?.es === target || entry.path?.en === target,
  )
  const title = route?.head.title[locale] ?? 'winzu projects'
  const copy = {
    line: REDIRECT_LINE[locale],
    link: redirectLink(target, locale),
  }
  const canonical = absoluteUrl(target)
  const href = escapeHtml(target)
  return `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/icons/favicon_orange.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta name="robots" content="noindex" />
    <meta http-equiv="refresh" content="0;url=${href}" />
    <meta name="theme-color" content="#F6F3EC" />
  </head>
  <body>
    <p>${escapeHtml(copy.line)}</p>
    <p><a href="${href}">${escapeHtml(copy.link)}</a></p>
    <script>location.replace(${JSON.stringify(target)})</script>
  </body>
</html>
`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
