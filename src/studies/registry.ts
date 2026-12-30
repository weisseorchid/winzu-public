import type { Locale, RouteId } from '../routes/manifest'

export type StudyId = 'two-gestures' | 'tidal' | 'umbra'

type Copy = { readonly es: string; readonly en: string }

export type StudyEntry = {
  id: StudyId
  number: string
  year: number
  route: Extract<RouteId, 'two-gestures' | 'tidal' | 'umbra'>
  title: Copy
  caption: Copy
  medium: Copy
  dimensions: Copy
  compactLine: Copy
  soWhat: Copy
  sourcePath: string
}

/** Interactive studies, in catalogue order. Add a row here to list a new piece. */
export const studies: readonly StudyEntry[] = [
  {
    id: 'two-gestures',
    number: '001',
    year: 2026,
    route: 'two-gestures',
    title: { es: 'Dos gestos', en: 'Two Gestures' },
    caption: {
      es: 'Dos pinceles dejan tinta que se desvanece.',
      en: 'Two brushes leave ink that fades.',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: '44 cerdas por pincel · 6 kB',
      en: '44 bristles per brush · 6 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 44 cerdas · 6 kB',
      en: 'Canvas 2D · 44 bristles · 6 kB',
    },
    soWhat: {
      es: 'PAINT es el gesto. Dos pinceles recorren el papel sin mano visible: uno húmedo, uno seco. La tinta permanece un momento, se adelgaza y desaparece. No queda trazo que se pueda guardar.',
      en: 'PAINT is gesture. Two brushes travel the paper with no visible hand: one wet, one dry. The ink remains for a moment, thins, and vanishes. No stroke can be kept.',
    },
    sourcePath: 'src/components/TwoGestures/engine.ts',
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
      es: '45 hilos · 6 kB',
      en: '45 wires · 6 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 45 hilos · 6 kB',
      en: 'Canvas 2D · 45 wires · 6 kB',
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
      es: 'Ciclo de 78 s · 6 kB',
      en: '78 s cycle · 6 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 78 s · 6 kB',
      en: 'Canvas 2D · 78 s · 6 kB',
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
