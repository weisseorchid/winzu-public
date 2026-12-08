import { en } from '../i18n/locales/en'
import { es } from '../i18n/locales/es'
import { routeById, type Locale, type RouteId } from '../routes/manifest'
import { absoluteUrl, SITE_ORIGIN } from './url'

const messages = { es, en } as const

const OG_LOCALE = { es: 'es_ES', en: 'en_GB' } as const

const THEME_COLOR = '#F6F3EC'

export type HeadTag =
  | { kind: 'meta'; name?: string; property?: string; content: string }
  | { kind: 'link'; rel: string; href: string; hreflang?: string }
  | { kind: 'jsonld'; json: string }

export type DocumentHead = {
  lang: Locale
  title: string
  tags: HeadTag[]
}

const datasetModified =
  typeof __WINZU_DATASET_MODIFIED__ === 'string' &&
  __WINZU_DATASET_MODIFIED__.length > 0
    ? __WINZU_DATASET_MODIFIED__
    : null

const datasetLicense =
  typeof __WINZU_DATASET_LICENSE__ === 'string' &&
  __WINZU_DATASET_LICENSE__.length > 0
    ? __WINZU_DATASET_LICENSE__
    : null

export function describeHead(id: RouteId, locale: Locale): DocumentHead {
  const route = routeById(id)
  const title = route.head.title[locale]
  const description = route.head.description[locale]
  const path = route.path?.[locale] ?? null
  const canonical = path ? absoluteUrl(path) : null
  const robots = route.head.noindex ? 'noindex' : 'index, follow'
  const tags: HeadTag[] = [
    { kind: 'meta', name: 'description', content: description },
    { kind: 'meta', name: 'robots', content: robots },
    { kind: 'meta', name: 'theme-color', content: THEME_COLOR },
  ]

  if (canonical && route.path) {
    tags.push({ kind: 'link', rel: 'canonical', href: canonical })
    for (const alternate of ['es', 'en'] as const) {
      tags.push({
        kind: 'link',
        rel: 'alternate',
        hreflang: alternate,
        href: absoluteUrl(route.path[alternate]),
      })
    }
    tags.push({
      kind: 'link',
      rel: 'alternate',
      hreflang: 'x-default',
      href: absoluteUrl(route.path.es),
    })
  }

  tags.push(
    { kind: 'meta', property: 'og:type', content: route.head.type },
    { kind: 'meta', property: 'og:title', content: title },
    { kind: 'meta', property: 'og:description', content: description },
    { kind: 'meta', property: 'og:site_name', content: 'winzu projects' },
    { kind: 'meta', property: 'og:locale', content: OG_LOCALE[locale] },
    { kind: 'meta', name: 'twitter:card', content: 'summary' },
  )
  if (canonical) {
    tags.push({ kind: 'meta', property: 'og:url', content: canonical })
  }

  const jsonLd = structuredData(id, locale, description, canonical)
  if (jsonLd) tags.push({ kind: 'jsonld', json: jsonLd })

  return { lang: locale, title, tags }
}

export function headTagsHtml(head: DocumentHead): string {
  const lines = [`<title>${escapeHtml(head.title)}</title>`]
  for (const tag of head.tags) lines.push(renderTag(tag))
  return lines.join('\n    ')
}

export function applyDocumentHead(id: RouteId, locale: Locale): void {
  const head = describeHead(id, locale)
  document.documentElement.lang = head.lang
  document.title = head.title
  document.head.querySelectorAll('[data-winzu]').forEach((node) => {
    node.remove()
  })
  for (const tag of head.tags) {
    document.head.append(createTag(tag))
  }
}

function structuredData(
  id: RouteId,
  locale: Locale,
  description: string,
  canonical: string | null,
): string | null {
  if (id === 'home' && canonical) {
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'winzu projects',
      url: canonical,
      description,
      inLanguage: locale,
    })
  }

  if (id === 'insurers' && canonical) {
    const data: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: messages[locale].insurers.heading,
      description,
      url: canonical,
      creator: {
        '@type': 'Organization',
        name: 'winzu',
        url: `${SITE_ORIGIN}/`,
      },
      creditText: 'DGSFP',
      isBasedOn: {
        '@type': 'CreativeWork',
        name: 'DGSFP',
      },
    }
    if (datasetModified) data.dateModified = datasetModified
    if (datasetLicense) data.license = datasetLicense
    return JSON.stringify(data)
  }

  return null
}

function renderTag(tag: HeadTag): string {
  if (tag.kind === 'jsonld') {
    const json = tag.json.replaceAll('<', '\\u003c')
    return `<script type="application/ld+json" data-winzu>${json}</script>`
  }
  if (tag.kind === 'link') {
    const hreflang = tag.hreflang
      ? ` hreflang="${escapeHtml(tag.hreflang)}"`
      : ''
    return `<link rel="${escapeHtml(tag.rel)}"${hreflang} href="${escapeHtml(tag.href)}" data-winzu>`
  }
  if (tag.property) {
    return `<meta property="${escapeHtml(tag.property)}" content="${escapeHtml(tag.content)}" data-winzu>`
  }
  return `<meta name="${escapeHtml(tag.name ?? '')}" content="${escapeHtml(tag.content)}" data-winzu>`
}

function createTag(tag: HeadTag): HTMLElement {
  if (tag.kind === 'jsonld') {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-winzu', '')
    script.textContent = tag.json
    return script
  }
  if (tag.kind === 'link') {
    const link = document.createElement('link')
    link.rel = tag.rel
    link.href = tag.href
    if (tag.hreflang) link.hreflang = tag.hreflang
    link.setAttribute('data-winzu', '')
    return link
  }
  const meta = document.createElement('meta')
  if (tag.property) meta.setAttribute('property', tag.property)
  else meta.setAttribute('name', tag.name ?? '')
  meta.content = tag.content
  meta.setAttribute('data-winzu', '')
  return meta
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
