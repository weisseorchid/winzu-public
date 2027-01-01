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

const HOME_TITLE = {
  es: 'winzu projects · laboratorio abierto de datos públicos',
  en: 'winzu projects · open lab for public data',
} as const

const HOME_DESCRIPTION = {
  es: 'Un laboratorio abierto de datos públicos. Cada proyecto publica sus fuentes y su código.',
  en: 'An open lab for public data. Every project publishes its sources and its code.',
} as const

const INSURERS_TITLE = {
  es: 'Seguros en España · winzu projects',
  en: 'Insurance in Spain · winzu projects',
} as const

export const routes = [
  {
    id: 'home',
    path: { es: '/', en: '/en/' },
    lastmod: '2026-12-08',
    head: {
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'insights',
    path: { es: '/insights/', en: '/en/insights/' },
    module: 'src/insights/InsightsPage.tsx',
    lastmod: '2026-12-08',
    head: {
      title: {
        es: 'Insights · winzu projects',
        en: 'Insights · winzu projects',
      },
      description: {
        es: 'Cifras comprobadas con los datos públicos de winzu. Cada insight enseña el recuento, la fuente y el proyecto del que sale.',
        en: 'Figures checked against winzu public data. Each insight shows the count, the source, and the project it comes from, not market share.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'projects',
    path: { es: '/projects/', en: '/en/projects/' },
    module: 'src/projects/ProjectsPage.tsx',
    lastmod: '2026-12-31',
    head: {
      title: {
        es: 'Proyectos · winzu projects',
        en: 'Projects · winzu projects',
      },
      description: {
        es: '¿Tienes algo que aportar a winzu? Puedes traer datos, código, una pieza creativa o un proyecto real. Cada ficha muestra quién colabora.',
        en: 'Got something to bring to winzu? Bring data, code, a creative piece, or a real-world project. Each card shows the repository and who contributes.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'legal',
    path: { es: '/legal/', en: '/en/legal/' },
    module: 'src/legal/LegalHubPage.tsx',
    lastmod: '2026-12-24',
    head: {
      title: {
        es: 'Aviso legal · winzu projects',
        en: 'Legal · winzu projects',
      },
      description: {
        es: 'Aviso legal de winzu.es: política de privacidad, condiciones de uso y gestión de cookies, para consultar los textos y cambiar o retirar el consentimiento.',
        en: 'Legal notice for winzu.es: the privacy policy, terms of use, and cookie settings, so you can read each document and change or withdraw consent.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'privacy',
    path: { es: '/privacy/', en: '/en/privacy/' },
    module: 'src/legal/LegalPage.tsx',
    lastmod: '2026-12-08',
    head: {
      title: {
        es: 'Privacidad · winzu projects',
        en: 'Privacy · winzu projects',
      },
      description: {
        es: 'Política de privacidad de winzu.es: responsable del tratamiento, finalidades, bases legales, conservación de los datos y derechos de las personas usuarias.',
        en: 'Privacy policy for winzu.es: who controls the data, why it is processed, the legal bases, how long it is kept, and the rights of people using this site.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'terms',
    path: { es: '/terms/', en: '/en/terms/' },
    module: 'src/legal/LegalPage.tsx',
    lastmod: '2026-12-08',
    head: {
      title: {
        es: 'Condiciones · winzu projects',
        en: 'Terms · winzu projects',
      },
      description: {
        es: 'Condiciones de uso de winzu.es: qué cubre el sitio, cómo se usan los contenidos publicados y qué límites tienen los proyectos, datos y textos.',
        en: 'Terms of use for winzu.es: what this site covers, how published material may be used, and the limits of the projects, data, and writing from this lab.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'studies',
    path: { es: '/studies/', en: '/en/studies/' },
    module: 'src/studies/StudiesPage.tsx',
    lastmod: '2026-12-31',
    head: {
      title: {
        es: 'Estudios · winzu projects',
        en: 'Studies · winzu projects',
      },
      description: {
        es: 'Galería de estudios interactivos de winzu. Cada ficha abre una pieza visual o matemática, con su número, su idea y una vista propia.',
        en: 'Gallery of interactive winzu studies. Each card opens a visual or mathematical piece, with its number, its idea, and a view of its own.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'duals',
    path: { es: '/studies/duals/', en: '/en/studies/duals/' },
    module: 'src/studies/DualsStudyPage.tsx',
    lastmod: '2026-12-25',
    head: {
      title: {
        es: 'DUALS · winzu projects',
        en: 'DUALS · winzu projects',
      },
      description: {
        es: 'Estudio Nº 001: DUALS. Dos pinceles recorren un lienzo de marfil y dejan trazos de tinta que se desvanecen, sin interacción.',
        en: 'Study No. 001: DUALS. Two brushes travel an ivory canvas and leave ink strokes that fade away, with no pointer input at all.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'tidal',
    path: { es: '/studies/tidal/', en: '/en/studies/tidal/' },
    module: 'src/studies/TidalStudyPage.tsx',
    lastmod: '2026-12-25',
    head: {
      title: {
        es: 'TIDAL · winzu projects',
        en: 'TIDAL · winzu projects',
      },
      description: {
        es: 'Estudio Nº 002: TIDAL. Un paraboloide hiperbólico de hilos finos respira y lleva ondas viajeras sobre un espacio de marfil vacío.',
        en: 'Study No. 002: TIDAL. A hyperbolic paraboloid of thin wires breathes and carries travelling waves across an empty ivory space.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'umbra',
    path: { es: '/studies/umbra/', en: '/en/studies/umbra/' },
    module: 'src/studies/UmbraStudyPage.tsx',
    lastmod: '2026-12-29',
    head: {
      title: {
        es: 'UMBRA · winzu projects',
        en: 'UMBRA · winzu projects',
      },
      description: {
        es: 'Estudio Nº 003: UMBRA. LUMEN y UMBRA orbitan un centro invisible en sentidos opuestos; al alinearse, un eclipse oscurece todo el fondo.',
        en: 'Study No. 003: UMBRA. LUMEN and UMBRA orbit an unseen centre in opposite directions; when they align, an eclipse darkens the whole field.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'fracture',
    path: { es: '/studies/fracture/', en: '/en/studies/fracture/' },
    module: 'src/studies/FractureStudyPage.tsx',
    lastmod: '2026-12-31',
    head: {
      title: {
        es: 'FRACTURE · winzu projects',
        en: 'FRACTURE · winzu projects',
      },
      description: {
        es: 'Estudio Nº 004: FRACTURE. Un cristal en tensión se rompe bajo el dedo; las grietas salen del golpe y el paño acaba por recomponerse.',
        en: 'Study No. 004: FRACTURE. A pane of glass under tension breaks at a touch; cracks spread from the impact and the pane slowly mends.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'apocalypse',
    path: { es: '/studies/apocalypse/', en: '/en/studies/apocalypse/' },
    module: 'src/studies/ApocalypseStudyPage.tsx',
    lastmod: '2027-01-01',
    head: {
      title: {
        es: 'APOCALYPSE · winzu projects',
        en: 'APOCALYPSE · winzu projects',
      },
      description: {
        es: 'Estudio Nº 005: APOCALYPSE. Un campo de ceros y unos se llena, se replica y se concentra hasta apagarse, y el ciclo vuelve a empezar.',
        en: 'Study No. 005: APOCALYPSE. A field of zeros and ones fills, copies itself, and gathers until it goes dark, then the cycle starts again.',
      },
      type: 'website',
      noindex: false,
    },
  },
  {
    id: 'insurers',
    path: INSURERS_PATH,
    module: 'src/data/insurers/InsurersPage.tsx',
    lastmod: '2026-12-08',
    head: {
      title: INSURERS_TITLE,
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
 * Paths with no page of their own. They are real files so old links keep
 * working on GitHub Pages. Each one sends people to a page that exists.
 */
export const redirects = [
  { from: DATA_SECTION_PATH.es, to: '/insights/' },
  { from: DATA_SECTION_PATH.en, to: '/en/insights/' },
  { from: '/about/', to: '/projects/' },
  { from: '/en/about/', to: '/en/projects/' },
  { from: '/datos/', to: INSURERS_PATH.es },
  { from: '/datos/seguros/', to: INSURERS_PATH.es },
  { from: '/studies/two-gestures/', to: '/studies/duals/' },
  { from: '/en/studies/two-gestures/', to: '/en/studies/duals/' },
] as const

export function assertHeadCopy(): void {
  const descriptions = new Set<string>()
  for (const route of routes) {
    for (const locale of locales) {
      const title = route.head.title[locale]
      const description = route.head.description[locale]
      const label = `${route.id}/${locale}`
      if (title.length > 60) {
        throw new Error(`${label} title must be <= 60 chars (${title.length})`)
      }
      if (route.id === 'home') {
        if (title !== HOME_TITLE[locale]) {
          throw new Error(`${label} title does not match the home headline`)
        }
        if (description !== HOME_DESCRIPTION[locale]) {
          throw new Error(
            `${label} description must be the headline plus the subtitle`,
          )
        }
      } else {
        if (route.id === 'insurers' && title !== INSURERS_TITLE[locale]) {
          throw new Error(`${label} title must name the insurance page`)
        }
        if (!title.endsWith('· winzu projects')) {
          throw new Error(`${label} title must end with "· winzu projects"`)
        }
        if (description.length < 120 || description.length > 160) {
          throw new Error(
            `${label} description must be 120–160 chars (${description.length})`,
          )
        }
      }
      if (descriptions.has(description)) {
        throw new Error(`${label} description is duplicated`)
      }
      descriptions.add(description)
    }
  }
}
