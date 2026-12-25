import type { Locale } from '../routes/manifest'

type Copy = {
  title: string
  dek: string
  studyNumber: (number: string) => string
  openStudy: string
  back: string
  modeLabel: string
  structural: string
  fluid: string
  tidalStill: string
  tidalLive: string
}

const es: Copy = {
  title: 'Estudios',
  dek: 'Piezas interactivas del laboratorio. Cada estudio tiene un número, una idea y una vista propia.',
  studyNumber: (number) => `Estudio Nº ${number}`,
  openStudy: 'Abrir el estudio',
  back: 'Estudios',
  modeLabel: 'Modo de la superficie',
  structural: 'Estructural',
  fluid: 'Fluido',
  tidalStill: 'Paraboloide hiperbólico de hilos, en reposo',
  tidalLive: 'Paraboloide hiperbólico de hilos que respira y lleva ondas',
}

const en: Copy = {
  title: 'Studies',
  dek: 'Interactive pieces from the lab. Each study has a number, an idea, and a view of its own.',
  studyNumber: (number) => `Study Nº ${number}`,
  openStudy: 'Open the study',
  back: 'Studies',
  modeLabel: 'Surface mode',
  structural: 'Structural',
  fluid: 'Fluid',
  tidalStill: 'Hyperbolic paraboloid of wires, at rest',
  tidalLive: 'Breathing hyperbolic paraboloid of wires carrying waves',
}

export function studiesCopy(locale: Locale): Copy {
  return locale === 'es' ? es : en
}
