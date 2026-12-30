import type { Locale, RouteId } from '../routes/manifest'

export type StudyId = 'duals' | 'tidal' | 'umbra'

type Copy = { readonly es: string; readonly en: string }

/** Stanzas of poem lines. Other studies can switch from prose later. */
export type StudyPoem = readonly (readonly string[])[]

type LocalizedPoem = { readonly es: StudyPoem; readonly en: StudyPoem }

export type StudyEntry = {
  id: StudyId
  number: string
  year: number
  route: Extract<RouteId, 'duals' | 'tidal' | 'umbra'>
  title: Copy
  caption: Copy
  medium: Copy
  dimensions: Copy
  compactLine: Copy
  soWhat?: Copy
  poem?: LocalizedPoem
  sourcePath: string
}

/** Interactive studies, in catalogue order. Add a row here to list a new piece. */
export const studies: readonly StudyEntry[] = [
  {
    id: 'duals',
    number: '001',
    year: 2026,
    route: 'duals',
    title: { es: 'DUALS', en: 'DUALS' },
    caption: {
      es: 'Dos pinceles dejan tinta que se desvanece.',
      en: 'Two brushes leave ink that fades.',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: '44 cerdas por pincel · 3 kB',
      en: '44 bristles per brush · 3 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 44 cerdas · 3 kB',
      en: 'Canvas 2D · 44 bristles · 3 kB',
    },
    poem: {
      es: [
        [
          'El caos busca el orden,',
          'Engreído y triste su compás',
          'Que todo lo rompe.',
        ],
        ['La tinta y la sangre', 'Cuentan una historia', 'Del alma del hombre'],
      ],
      en: [
        [
          'Chaos craves for order,',
          'In a proud and sad dance',
          'That breaks it all',
        ],
        ['Ink and blood together', 'Tell us a story', 'Of the soul of men'],
      ],
    },
    sourcePath: 'src/studies/duals/engine.ts',
  },
  {
    id: 'tidal',
    number: '002',
    year: 2026,
    route: 'tidal',
    title: { es: 'TIDAL', en: 'TIDAL' },
    caption: {
      es: 'Matemáticas en movimiento',
      en: 'Mathematics in motion',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: '45 hilos · 5 kB',
      en: '45 wires · 5 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 45 hilos · 5 kB',
      en: 'Canvas 2D · 45 wires · 5 kB',
    },
    soWhat: {
      es: 'Una superficie sin sustancia. Un paraboloide hiperbólico hecho solo de rectas: cada hilo es una regla, y la curvatura nace en el cruce. La superficie respira; las ondas viajan sin materia que las sostenga.',
      en: 'A surface without substance. A hyperbolic paraboloid made only of straight lines: each wire is a ruler, and curvature appears where they cross. The surface breathes; waves travel with nothing to hold them.',
    },
    sourcePath: 'src/studies/tidal/engine.ts',
  },
  {
    id: 'umbra',
    number: '003',
    year: 2026,
    route: 'umbra',
    title: { es: 'UMBRA', en: 'UMBRA' },
    caption: {
      es: 'La danza de la luz y la sombra',
      en: 'The dance of light and shadow',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: 'Ciclo de 78 s · 7 kB',
      en: '78 s cycle · 7 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 78 s · 7 kB',
      en: 'Canvas 2D · 78 s · 7 kB',
    },
    soWhat: {
      es: 'La danza de la luz y la sombra. El eclipse no es un objeto que cubre a otro, sino un suceso que oscurece el mundo entero. LUMEN y UMBRA orbitan un centro invisible; al alinearse, el fondo se vuelve noche.',
      en: 'The dance of light and shadow. The eclipse is not one object covering another, but an event that darkens the whole world. LUMEN and UMBRA orbit an unseen centre; when they align, the field becomes night.',
    },
    sourcePath: 'src/studies/umbra/engine.ts',
  },
]

export function studyById(id: StudyId): StudyEntry {
  const study = studies.find((entry) => entry.id === id)
  if (!study) throw new Error(`Unknown study ${id}`)
  return study
}

export function studyTitle(study: StudyEntry, locale: Locale): string {
  return study.title[locale]
}

export function studyCaption(study: StudyEntry, locale: Locale): string {
  return study.caption[locale]
}

export function studyCartelaTitle(study: StudyEntry, locale: Locale): string {
  return `${study.title[locale]}, ${study.year}`
}

export function studySoWhat(study: StudyEntry, locale: Locale): string {
  const text = study.soWhat?.[locale]
  if (!text) throw new Error(`Study ${study.id} has no so-what text`)
  return text
}

export function studyPoem(study: StudyEntry, locale: Locale): StudyPoem {
  const poem = study.poem?.[locale]
  if (!poem) throw new Error(`Study ${study.id} has no poem`)
  return poem
}
