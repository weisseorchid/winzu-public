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
  interpretation: Copy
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
      es: 'de las 1.068 aseguradoras activas del registro proceden de Alemania, Francia, Irlanda o Luxemburgo.',
      en: 'of the 1,068 active insurers in the register are based in Germany, France, Ireland or Luxembourg.',
    },
    interpretation: {
      es: 'El origen ayuda a describir la estructura internacional del registro. No muestra primas ni cuota de mercado.',
      en: 'Country of origin helps describe the register’s international structure. It does not show premiums or market share.',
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
      es: 'Fuente: registro público de la DGSFP. Cuenta entidades activas.',
      en: 'Source: public DGSFP register. It counts active entities.',
    },
    meta: {
      es: 'Registro DGSFP · entidades activas · 1 dic 2026',
      en: 'DGSFP register · active entities · 1 Dec 2026',
    },
    linkLabel: {
      es: 'Explorar el registro',
      en: 'Explore the register',
    },
    cta: {
      es: 'Explorar el registro de seguros',
      en: 'Explore the insurance register',
    },
    asOf: '2026-12-01',
    verified: true,
    projectRoute: 'insurers',
  },
] as const satisfies readonly Insight[]

export function copy<T extends Copy>(text: T, locale: Locale): string {
  return text[locale]
}
