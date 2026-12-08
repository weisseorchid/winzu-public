import type { Locale } from '../routes/manifest'

type Copy = { readonly es: string; readonly en: string }

export type SegmentKind = 'highlight' | 'base' | 'rest'

export type ProportionValue = {
  id: 'cluster' | 'spain' | 'rest'
  value: number
  kind: SegmentKind
  label: Copy
}

export type Insight = {
  id: string
  figure: string
  sentence: Copy
  chart: {
    kind: 'proportion'
    label: Copy
    values: readonly ProportionValue[]
    aria: Copy
  }
  source: Copy
  meta: Copy
  linkLabel: Copy
  cta: Copy
  asOf: string
  verified: boolean
  projectRoute: string
}

export const insights = [
  {
    id: 'active-insurer-origin',
    figure: '51 %',
    sentence: {
      es: 'de las 1.068 aseguradoras activas vienen de solo cuatro países.',
      en: 'of the 1,068 active insurers come from just four countries.',
    },
    chart: {
      kind: 'proportion',
      label: {
        es: 'Origen de las entidades activas',
        en: 'Origin of the active entities',
      },
      values: [
        {
          id: 'cluster',
          value: 546,
          kind: 'highlight',
          label: {
            es: 'Alemania, Francia, Irlanda y Luxemburgo',
            en: 'Germany, France, Ireland and Luxembourg',
          },
        },
        {
          id: 'spain',
          value: 163,
          kind: 'base',
          label: { es: 'España', en: 'Spain' },
        },
        {
          id: 'rest',
          value: 359,
          kind: 'rest',
          label: { es: 'Resto', en: 'Other countries' },
        },
      ],
      aria: {
        es: 'Barra proporcional sobre 1.068 entidades: cuatro países 546, España 163, resto 359.',
        en: 'Proportional bar of 1,068 entities: four countries 546, Spain 163, rest 359.',
      },
    },
    source: {
      es: 'Fuente: DGSFP. Cuenta entidades, no cuota de mercado.',
      en: 'Source: DGSFP. It counts entities, not market share.',
    },
    meta: {
      es: 'Datos · 1 dic 2026',
      en: 'Data · 1 Dec 2026',
    },
    linkLabel: {
      es: 'Seguros en España',
      en: 'Insurance in Spain',
    },
    cta: {
      es: 'Ver los datos de seguros',
      en: 'See the insurance data',
    },
    asOf: '2026-12-01',
    verified: true,
    projectRoute: 'insurers',
  },
] as const satisfies readonly Insight[]

export function copy<T extends Copy>(text: T, locale: Locale): string {
  return text[locale]
}
