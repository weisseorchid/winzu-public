/**
 * Public routes. Paths are English. Spanish is the default locale at the root;
 * English mirrors the same path under `/en/`. Paths use a trailing slash
 * because GitHub Pages serves `/x/index.html` and redirects `/x` to `/x/`.
 * `module` is the lazy client entry whose built CSS is linked into that page.
 */
export const locales = ['es', 'en'] as const

export type Locale = (typeof locales)[number]

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

type Copy = { readonly es: string; readonly en: string }

export type RouteHead = {
  title: Copy
  description: Copy
  type: 'website' | 'article'
  noindex?: boolean
}

export type RouteEntry = {
  id: string
  /** Null for the not-found shell, which has no public URL of its own. */
  path: Copy | null
  module?: string
  /** Sitemap lastmod. A fixed date, not the build clock. */
  lastmod?: string
  head: RouteHead
}

const INSURERS_PATH = {
  es: '/data/insurance/',
  en: '/en/data/insurance/',
} as const

const DATA_SECTION_PATH = {
  es: '/data/',
  en: '/en/data/',
} as const

export const routes = [
  {
    id: 'home',
    path: { es: '/', en: '/en/' },
    lastmod: '2026-12-01',
    head: {
      title: {
        es: 'Laboratorio abierto · winzu projects',
        en: 'Open lab · winzu projects',
      },
      description: {
        es: 'winzu es un laboratorio abierto, hecho entre varias personas. Publicamos proyectos, datos y ensayos a partir de registros públicos, con las fuentes a la vista.',
        en: 'winzu is an open lab, made by several people. We publish projects, data and essays drawn from public records, always with the sources and their limits in view.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'insurers',
    path: INSURERS_PATH,
    module: 'src/data/insurers/InsurersPage.tsx',
    lastmod: '2026-12-01',
    head: {
      title: {
        es: 'Datos de seguros · winzu projects',
        en: 'Insurance data · winzu projects',
      },
      description: {
        es: 'Entidades activas en el registro de la DGSFP: país de origen, ramos autorizados y año de autorización. Cifras del censo actual, no una historia del mercado.',
        en: 'Active entities in the Spanish DGSFP register: country of origin, authorized lines and year of authorization. Current census counts, not a market history.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'not-found',
    path: null,
    module: 'src/not-found/NotFoundPage.tsx',
    head: {
      title: {
        es: 'Página no encontrada · winzu projects',
        en: 'Page not found · winzu projects',
      },
      description: {
        es: 'Esta dirección no lleva a ninguna página de winzu. El laboratorio publica proyectos, datos y análisis; puedes volver al inicio o abrir el registro de seguros.',
        en: 'This address does not lead to a page on winzu. The laboratory publishes projects, data and analysis; you can return home or open the insurance register.',
      },
      type: 'website',
      noindex: true,
    },
  },
] as const satisfies readonly RouteEntry[]

export type RouteId = (typeof routes)[number]['id']

export function isRouteId(value: string): value is RouteId {
  return routes.some((route) => route.id === value)
}

export function routeById(id: RouteId): (typeof routes)[number] {
  const route = routes.find((entry) => entry.id === id)
  if (!route) throw new Error(`Unknown route ${id}`)
  return route
}

/**
 * Paths with no page yet. They are real files so old links keep working.
 * Each one sends people to the insurers dataset in the same locale.
 */
export const redirects = [
  { from: DATA_SECTION_PATH.es, to: INSURERS_PATH.es },
  { from: DATA_SECTION_PATH.en, to: INSURERS_PATH.en },
  { from: '/datos/', to: INSURERS_PATH.es },
  { from: '/datos/seguros/', to: INSURERS_PATH.es },
] as const

export function dataSectionPath(locale: Locale): string {
  return DATA_SECTION_PATH[locale]
}

export function assertHeadCopy(): void {
  const descriptions = new Set<string>()
  for (const route of routes) {
    for (const locale of locales) {
      const title = route.head.title[locale]
      const description = route.head.description[locale]
      const label = `${route.id}/${locale}`
      if (title.length > 60 || !title.endsWith('· winzu projects')) {
        throw new Error(
          `${label} title must end with "· winzu projects" and be <= 60 chars (${title.length})`,
        )
      }
      if (description.length < 120 || description.length > 160) {
        throw new Error(
          `${label} description must be 120–160 chars (${description.length})`,
        )
      }
      if (descriptions.has(description)) {
        throw new Error(`${label} description is duplicated`)
      }
      descriptions.add(description)
    }
  }
}
