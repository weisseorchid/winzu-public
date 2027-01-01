import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/apocalypse/engine.ts'

export const apocalypseHow: LocalizedHow = {
  es: {
    lead: 'Un campo de ceros y unos nace casi vacío, se copia a sí mismo y se concentra hasta apagarse. El ciclo vuelve a empezar con otra semilla.',
    entries: [
      {
        title: 'Nacimientos por densidad',
        fn: 'birthProbability',
        file: ENGINE,
        formula: 'birthProbability',
        body: 'Cada celda vacía puede recibir un dígito. P crece con la densidad vecina ρ, la fase φ, el ruido n y el tirón del atractor a, y queda entre 0 y 0,94. Así aparecen grupos y claros.',
      },
      {
        title: 'Motivos que se copian',
        fn: 'mutateBit',
        file: ENGINE,
        formula: 'mutateBit',
        body: 'En cada ciclo se eligen unos motivos de ocho bits. Se escriben en horizontal y, en el contagio, se copian a la fila vecina. Cada bit puede invertirse con una probabilidad pequeña.',
      },
      {
        title: 'Atractor y entropía',
        fn: 'attractorWeight',
        file: ENGINE,
        formula: 'attractorWeight',
        also: [{ fn: 'fieldEntropy', file: ENGINE }],
        body: 'Un punto cercano al centro atrae nacimientos y apila dígitos hasta formar una masa casi negra. La entropía de vacío, ceros y unos mide el desorden y adelanta el colapso.',
      },
      {
        title: 'Semilla y extinción',
        fn: 'fadeDigit',
        file: ENGINE,
        formula: 'fadeDigit',
        body: 'Cada ciclo parte de una semilla propia. Al final un vacío se abre y la tinta de cada dígito se desvanece. Tras un silencio breve, el campo vuelve a nacer.',
      },
    ],
  },
  en: {
    lead: 'A field of zeros and ones begins almost empty, copies itself, and gathers until it goes dark. The cycle starts again from another seed.',
    entries: [
      {
        title: 'Births by density',
        fn: 'birthProbability',
        file: ENGINE,
        formula: 'birthProbability',
        body: 'Each empty cell may receive a digit. P rises with neighbouring density ρ, phase φ, noise n, and attractor pull a, and stays between 0 and 0.94. Clusters and voids appear.',
      },
      {
        title: 'Motifs that copy',
        fn: 'mutateBit',
        file: ENGINE,
        formula: 'mutateBit',
        body: 'Each cycle chooses a few eight-bit motifs. They are written in rows and, during contagion, copied onto the neighbouring row. Each bit may flip with a small probability.',
      },
      {
        title: 'Attractor and entropy',
        fn: 'attractorWeight',
        file: ENGINE,
        formula: 'attractorWeight',
        also: [{ fn: 'fieldEntropy', file: ENGINE }],
        body: 'A point near the centre attracts births and stacks digits into an almost black mass. The entropy of voids, zeros, and ones measures disorder and brings the collapse forward.',
      },
      {
        title: 'Seed and extinction',
        fn: 'fadeDigit',
        file: ENGINE,
        formula: 'fadeDigit',
        body: 'Each cycle starts from its own seed. At the end a void opens and the ink of each digit fades. After a short silence, the field is born again.',
      },
    ],
  },
}
