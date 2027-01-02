import type { Locale, RouteId } from '../routes/manifest'

export type StudyId = 'duals' | 'tidal' | 'umbra' | 'fracture' | 'apocalypse'

type Copy = { readonly es: string; readonly en: string }

/** Stanzas of poem lines. */
export type StudyPoem = readonly (readonly string[])[]

type LocalizedPoem = { readonly es: StudyPoem; readonly en: StudyPoem }

export type StudyEntry = {
  id: StudyId
  number: string
  year: number
  route: Extract<
    RouteId,
    'duals' | 'tidal' | 'umbra' | 'fracture' | 'apocalypse'
  >
  title: Copy
  caption: Copy
  medium: Copy
  dimensions: Copy
  compactLine: Copy
  poem: LocalizedPoem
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
    poem: {
      es: [
        [
          'La recta sueña con curvarse,',
          'Serena y tensa en su vaivén',
          'Que nada sostiene.',
        ],
        ['El hilo y el vacío', 'Guardan la memoria', 'De un mar sin orillas'],
      ],
      en: [
        [
          'The straight line longs to bend,',
          'Calm and taut in a sway',
          'That nothing holds',
        ],
        ['Thread and void together', 'Keep the memory', 'Of a shoreless sea'],
      ],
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
    poem: {
      es: [
        [
          'La sombra busca a la luz,',
          'Lenta y callada en su ronda',
          'Que todo lo apaga.',
        ],
        ['El día y la noche', 'Se abrazan un instante', 'Y vuelven a ser dos'],
      ],
      en: [
        [
          'Shadow seeks the light,',
          'In a slow and silent turn',
          'That dims it all',
        ],
        [
          'Day and night together',
          'Embrace for a moment',
          'And become two again',
        ],
      ],
    },
    sourcePath: 'src/studies/umbra/engine.ts',
  },
  {
    id: 'fracture',
    number: '004',
    year: 2026,
    route: 'fracture',
    title: { es: 'FRACTURE', en: 'FRACTURE' },
    caption: {
      es: 'Un cristal se rompe al tocarlo y luego se recompone.',
      en: 'A pane of glass breaks at a touch and then mends.',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: 'Ciclo de 24 s · 7 kB',
      en: '24 s cycle · 7 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 24 s · 7 kB',
      en: 'Canvas 2D · 24 s · 7 kB',
    },
    poem: {
      es: [
        [
          'La tensión busca el toque,',
          'Serena y muda en su espera',
          'Que todo lo quiebra.',
        ],
        ['El vidrio y la herida', 'Guardan la memoria', 'De un golpe que sana'],
      ],
      en: [
        [
          'Tension seeks the touch,',
          'Calm and mute in its wait',
          'That cracks it all',
        ],
        ['Glass and wound together', 'Keep the memory', 'Of a blow that heals'],
      ],
    },
    sourcePath: 'src/studies/fracture/engine.ts',
  },
  {
    id: 'apocalypse',
    number: '005',
    year: 2026,
    route: 'apocalypse',
    title: { es: 'APOCALYPSE', en: 'APOCALYPSE' },
    caption: {
      es: 'Secuencias de ceros y unos se copian hasta saturar el lienzo.',
      en: 'Sequences of zeros and ones copy until the canvas is saturated.',
    },
    medium: {
      es: 'Canvas 2D · TypeScript · 0 dependencias',
      en: 'Canvas 2D · TypeScript · 0 dependencies',
    },
    dimensions: {
      es: 'Ciclo de 126 s · 9 kB',
      en: '126 s cycle · 9 kB',
    },
    compactLine: {
      es: 'Canvas 2D · 126 s · 9 kB',
      en: 'Canvas 2D · 126 s · 9 kB',
    },
    poem: {
      es: [
        [
          'El todo busca la nada,',
          'Denso y mudo en su cifra',
          'Que todo lo consume.',
        ],
        ['El cero y el uno', 'Dicen lo que queda', 'Del fin que se repite'],
      ],
      en: [
        [
          'The whole seeks nothing,',
          'Dense and mute in its count',
          'That consumes it all',
        ],
        ['Zero and one together', 'Say what remains', 'Of an end that repeats'],
      ],
    },
    sourcePath: 'src/studies/apocalypse/engine.ts',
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

export function studyPoem(study: StudyEntry, locale: Locale): StudyPoem {
  return study.poem[locale]
}
