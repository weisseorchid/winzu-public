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
  seeData: string
  code: string
  contributors: (repo: string) => string
  contributeTitle: string
  propose: string
  dataset: string
  site: string
  coverage: (count: string, total: string, one: boolean) => string
  products: (one: boolean) => string
  lines: (one: boolean) => string
  commits: (weeks: number) => string
  bundle: string
  insurersCaption: string
  commitsCaption: string
  asOf: (date: string) => string
  sparkAria: (points: string) => string
  barsAria: (
    from: string,
    to: string,
    partial: boolean,
    values: string,
  ) => string
}

const es: Copy = {
  title: 'Proyectos',
  dek: 'Datos y código públicos. Cualquiera puede aportar.',
  kinds: { data: 'Datos', software: 'Software' },
  seeData: 'Ver los datos',
  code: 'Código',
  contributors: (repo) => `Colaboradores de ${repo} en GitHub`,
  contributeTitle: 'Colabora',
  propose: 'Propón un análisis',
  dataset: 'Comparte un conjunto de datos',
  site: 'Mejora esta web',
  coverage: (count, total, one) =>
    one
      ? `${count} de las ${total} aseguradoras activas tiene productos analizados.`
      : `${count} de las ${total} aseguradoras activas tienen productos analizados.`,
  products: (one) => (one ? 'producto analizado' : 'productos analizados'),
  lines: (one) => (one ? 'línea de código' : 'líneas de código'),
  commits: (weeks) =>
    weeks === 1 ? 'commits en 1 semana' : `commits en ${weeks} semanas`,
  bundle: 'de JavaScript al abrir la web (gzip)',
  insurersCaption: 'Aseguradoras con productos',
  commitsCaption: 'Commits por semana',
  asOf: (date) => `Datos a ${date}`,
  sparkAria: (points) => `Aseguradoras con productos analizados: ${points}.`,
  barsAria: (from, to, partial, values) =>
    partial
      ? `Commits por semana, de la semana del ${from} a la del ${to} (la última, en curso): ${values}.`
      : `Commits por semana, de la semana del ${from} a la del ${to}: ${values}.`,
}

const en: Copy = {
  title: 'Projects',
  dek: 'Public data and code. Anyone can contribute.',
  kinds: { data: 'Data', software: 'Software' },
  seeData: 'See the data',
  code: 'Code',
  contributors: (repo) => `Contributors to ${repo} on GitHub`,
  contributeTitle: 'Contribute',
  propose: 'Propose an analysis',
  dataset: 'Share a dataset',
  site: 'Improve this site',
  coverage: (count, total, one) =>
    one
      ? `${count} of the ${total} active insurers has analysed products.`
      : `${count} of the ${total} active insurers have analysed products.`,
  products: (one) => (one ? 'product analysed' : 'products analysed'),
  lines: (one) => (one ? 'line of code' : 'lines of code'),
  commits: (weeks) =>
    weeks === 1 ? 'commits in 1 week' : `commits in ${weeks} weeks`,
  bundle: 'of JavaScript when opening the site (gzip)',
  insurersCaption: 'Insurers with products',
  commitsCaption: 'Commits per week',
  asOf: (date) => `Data as of ${date}`,
  sparkAria: (points) => `Insurers with analysed products: ${points}.`,
  barsAria: (from, to, partial, values) =>
    partial
      ? `Commits per week, from the week of ${from} to the week of ${to} (the latest still in progress): ${values}.`
      : `Commits per week, from the week of ${from} to the week of ${to}: ${values}.`,
}

export function projectsCopy(locale: Locale): Copy {
  return locale === 'es' ? es : en
}
