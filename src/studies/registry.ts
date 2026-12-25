import type { Locale, RouteId } from '../routes/manifest'

export type StudyId = 'two-gestures' | 'tidal'

export type StudyEntry = {
  id: StudyId
  number: string
  route: Extract<RouteId, 'two-gestures' | 'tidal'>
  title: { readonly es: string; readonly en: string }
  caption: { readonly es: string; readonly en: string }
}

/** Interactive studies, in catalogue order. Add a row here to list a new piece. */
export const studies: readonly StudyEntry[] = [
  {
    id: 'two-gestures',
    number: '001',
    route: 'two-gestures',
    title: { es: 'Dos gestos', en: 'Two Gestures' },
    caption: {
      es: 'Dos pinceles dejan tinta que se desvanece.',
      en: 'Two brushes leave ink that fades.',
    },
  },
  {
    id: 'tidal',
    number: '002',
    route: 'tidal',
    title: { es: 'TIDAL', en: 'TIDAL' },
    caption: {
      es: 'Matemáticas en movimiento',
      en: 'Mathematics in motion',
    },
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
