import type { Locale } from '../routes/manifest'

type Copy = {
  title: string
  dek: string
  studyNumber: (number: string) => string
  studyNumberShort: (number: string) => string
  openStudy: string
  back: string
  backToStudies: string
  about: string
  howItWorks: string
  viewCode: string
  viewSource: string
  codeFiles: string
  modeLabel: string
  structural: string
  fluid: string
  tidalStill: string
  tidalLive: string
  sound: string
  umbraStill: string
  umbraLive: string
  fractureStill: string
  fractureLive: string
  apocalypseStill: string
  apocalypseLive: string
}

const es: Copy = {
  title: 'Estudios',
  dek: 'Piezas interactivas del laboratorio. Cada estudio tiene un número, una idea y una vista propia.',
  studyNumber: (number) => `Estudio Nº ${number}`,
  studyNumberShort: (number) => `Nº ${number}`,
  openStudy: 'Abrir el estudio',
  back: 'Estudios',
  backToStudies: 'Volver a estudios',
  about: 'Sobre la obra',
  howItWorks: 'Cómo funciona',
  viewCode: 'Ver código',
  viewSource: 'Ver el código completo en GitHub',
  codeFiles: 'Archivos de código',
  modeLabel: 'Modo de la superficie',
  structural: 'Estructural',
  fluid: 'Fluido',
  tidalStill: 'Paraboloide hiperbólico de hilos, en reposo',
  tidalLive: 'Paraboloide hiperbólico de hilos que respira y lleva ondas',
  sound: 'Sonido',
  umbraStill: 'Eclipse anular parcial de LUMEN y UMBRA, en reposo',
  umbraLive: 'LUMEN y UMBRA orbitan y producen un eclipse anular',
  fractureStill: 'Cristal en tensión, con una fractura en reposo',
  fractureLive:
    'Cristal en tensión que se rompe al tocarlo y luego se recompone',
  apocalypseStill: 'Campo de secuencias binarias, en reposo',
  apocalypseLive:
    'Secuencias de ceros y unos que se copian, saturan el lienzo y se borran',
}

const en: Copy = {
  title: 'Studies',
  dek: 'Interactive pieces from the lab. Each study has a number, an idea, and a view of its own.',
  studyNumber: (number) => `Study Nº ${number}`,
  studyNumberShort: (number) => `No. ${number}`,
  openStudy: 'Open the study',
  back: 'Studies',
  backToStudies: 'Back to studies',
  about: 'About the work',
  howItWorks: 'How it works',
  viewCode: 'View code',
  viewSource: 'View full source on GitHub',
  codeFiles: 'Code files',
  modeLabel: 'Surface mode',
  structural: 'Structural',
  fluid: 'Fluid',
  tidalStill: 'Hyperbolic paraboloid of wires, at rest',
  tidalLive: 'Breathing hyperbolic paraboloid of wires carrying waves',
  sound: 'Sound',
  umbraStill: 'Partial annular eclipse of LUMEN and UMBRA, at rest',
  umbraLive: 'LUMEN and UMBRA orbit and produce an annular eclipse',
  fractureStill: 'Pane of glass under tension, with a fracture at rest',
  fractureLive: 'Pane of glass under tension that breaks at a touch and mends',
  apocalypseStill: 'Field of binary sequences, at rest',
  apocalypseLive:
    'Sequences of zeros and ones that copy, saturate the canvas, and erase',
}

export function studiesCopy(locale: Locale): Copy {
  return locale === 'es' ? es : en
}
