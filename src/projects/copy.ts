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

type IssueDraft = { title: string; body: string }

type Copy = {
  title: string
  dek: string
  kinds: { data: string; software: string }
  seeData: string
  code: string
  contributors: (repo: string) => string
  contributorsLabel: string
  contributeTitle: string
  contributeDek: string
  propose: string
  dataset: string
  site: string
  proposeIssue: IssueDraft
  datasetIssue: IssueDraft
  siteIssue: IssueDraft
  coverage: (count: string, total: string, one: boolean) => string
  products: (one: boolean) => string
  lines: () => string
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
  contributorsLabel: 'Colaboradores',
  contributeTitle: 'Colabora',
  contributeDek:
    'Elige cómo quieres aportar. Cada opción abre una incidencia distinta.',
  propose: 'Propón un análisis',
  dataset: 'Comparte un conjunto de datos',
  site: 'Mejora esta web',
  proposeIssue: {
    title: 'Propuesta de análisis',
    body: 'Qué pregunta quieres responder con los datos públicos:\n\n',
  },
  datasetIssue: {
    title: 'Conjunto de datos',
    body: 'Qué datos puedes compartir, de dónde salen y cómo se pueden reutilizar:\n\n',
  },
  siteIssue: {
    title: 'Mejora de la web',
    body: 'Qué quieres cambiar en winzu.es y por qué:\n\n',
  },
  coverage: (count, total, one) =>
    one
      ? `${count} de las ${total} aseguradoras activas tiene productos analizados.`
      : `${count} de las ${total} aseguradoras activas tienen productos analizados.`,
  products: (one) => (one ? 'producto analizado' : 'productos analizados'),
  lines: () => 'líneas de código',
  commits: (weeks) =>
    `commits · ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}`,
  bundle: 'JS inicial (gzip)',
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
  contributorsLabel: 'Contributors',
  contributeTitle: 'Contribute',
  contributeDek:
    'Choose how you want to contribute. Each option opens a different issue.',
  propose: 'Propose an analysis',
  dataset: 'Share a dataset',
  site: 'Improve this site',
  proposeIssue: {
    title: 'Analysis proposal',
    body: 'What question do you want the public data to answer?\n\n',
  },
  datasetIssue: {
    title: 'Dataset',
    body: 'Which data can you share, where does it come from, and how can it be reused?\n\n',
  },
  siteIssue: {
    title: 'Site improvement',
    body: 'What do you want to change on winzu.es, and why?\n\n',
  },
  coverage: (count, total, one) =>
    one
      ? `${count} of the ${total} active insurers has analysed products.`
      : `${count} of the ${total} active insurers have analysed products.`,
  products: (one) => (one ? 'product analysed' : 'products analysed'),
  lines: () => 'lines of code',
  commits: (weeks) => `commits · ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`,
  bundle: 'initial JS (gzip)',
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
