import type { Locale } from '../routes/manifest'

const months = {
  es: [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ],
  en: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
} as const

export function formatInt(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'es' ? 'es-ES' : 'en-GB', {
    useGrouping: true,
  }).format(value)
}

/** One decimal, with the locale separator and a space before %. */
export function formatPercent(value: number, locale: Locale): string {
  const number = new Intl.NumberFormat(locale === 'es' ? 'es-ES' : 'en-GB', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
  return `${number} %`
}

export function formatKb(bytes: number, locale: Locale): string {
  return `${formatInt(Math.round(bytes / 1000), locale)} kB`
}

export function formatDay(
  iso: string,
  locale: Locale,
  withYear: boolean,
): string {
  const [year, month, day] = iso.split('-').map(Number)
  const name = months[locale][(month ?? 1) - 1] ?? ''
  const date = `${day} ${name}`
  return withYear ? `${date} ${year}` : date
}

type Copy = {
  title: string
  dek: string
  kinds: { data: string; software: string }
  seeMore: string
  code: string
  contributors: (repo: string) => string
  contributeTitle: string
  coverage: (count: string, total: string, one: boolean) => string
  products: (one: boolean) => string
  studies: (one: boolean) => string
  bundle: string
  insurersCaption: string
  asOf: (date: string) => string
  sparkAria: (points: string) => string
}

const es: Copy = {
  title: 'Proyectos',
  dek: '¿Tienes algo que aportar?',
  kinds: { data: 'Datos', software: 'Software' },
  seeMore: 'Ver más',
  code: 'Código',
  contributors: (repo) => `Colaboradores de ${repo} en GitHub`,
  contributeTitle: 'Colabora',
  coverage: (count, total, one) =>
    one
      ? `${count} de las ${total} aseguradoras activas tiene productos analizados.`
      : `${count} de las ${total} aseguradoras activas tienen productos analizados.`,
  products: (one) => (one ? 'producto analizado' : 'productos analizados'),
  studies: (one) => (one ? 'estudio publicado' : 'estudios publicados'),
  bundle: 'JS inicial (gzip)',
  insurersCaption: 'Aseguradoras con productos',
  asOf: (date) => `Datos a ${date}`,
  sparkAria: (points) => `Aseguradoras con productos analizados: ${points}.`,
}

const en: Copy = {
  title: 'Projects',
  dek: 'Got something to bring?',
  kinds: { data: 'Data', software: 'Software' },
  seeMore: 'See more',
  code: 'Code',
  contributors: (repo) => `Contributors to ${repo} on GitHub`,
  contributeTitle: 'Contribute',
  coverage: (count, total, one) =>
    one
      ? `${count} of the ${total} active insurers has analysed products.`
      : `${count} of the ${total} active insurers have analysed products.`,
  products: (one) => (one ? 'product analysed' : 'products analysed'),
  studies: (one) => (one ? 'published study' : 'published studies'),
  bundle: 'initial JS (gzip)',
  insurersCaption: 'Insurers with products',
  asOf: (date) => `Data as of ${date}`,
  sparkAria: (points) => `Insurers with analysed products: ${points}.`,
}

export function projectsCopy(locale: Locale): Copy {
  return locale === 'es' ? es : en
}
