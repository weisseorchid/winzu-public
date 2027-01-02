import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/apocalypse/engine.ts'

export const apocalypseHow: LocalizedHow = {
  es: {
    lead: 'Unas secuencias de ceros y unos se copian en el papel, llenan el lienzo y, al saturarse, se borran solas.',
    entries: [
      {
        title: 'Copias con desvío',
        fn: 'replicaOffset',
        file: ENGINE,
        formula: 'replicaOffset',
        body: 'Cada secuencia viva se copia al lado, encima o debajo, con un desvío irregular. El crecimiento no forma filas enteras.',
      },
      {
        title: 'Mutación y escala',
        fn: 'mutateBit',
        file: ENGINE,
        formula: 'mutateBit',
        body: 'Al copiarse, cada bit puede invertirse. A veces la copia alarga el motivo o lo escribe al doble de tamaño, y el parentesco sigue visible.',
      },
      {
        title: 'Saturación del campo',
        fn: 'saturationReady',
        file: ENGINE,
        formula: 'saturationReady',
        also: [{ fn: 'fieldEntropy', file: ENGINE }],
        body: 'Donde dos linajes se encuentran, gana el que tiene más vecinos. El campo se satura si el llenado llega al 95 por ciento, o si la entropía ya es casi máxima.',
      },
      {
        title: 'Borrado por linaje',
        fn: 'fadeDigit',
        file: ENGINE,
        formula: 'fadeDigit',
        body: 'El colapso empieza por las celdas más antiguas y sigue los tramos conectados. Tras un silencio breve, el ciclo nace con otra semilla.',
      },
    ],
  },
  en: {
    lead: 'Sequences of zeros and ones copy themselves onto the paper, fill the canvas, and erase themselves once the field is saturated.',
    entries: [
      {
        title: 'Copies with an offset',
        fn: 'replicaOffset',
        file: ENGINE,
        formula: 'replicaOffset',
        body: 'Each live sequence copies beside, above, or below itself, with an irregular offset. Growth never lays down whole rows.',
      },
      {
        title: 'Mutation and scale',
        fn: 'mutateBit',
        file: ENGINE,
        formula: 'mutateBit',
        body: 'When a sequence copies, each bit may flip. Sometimes the copy lengthens the motif or writes it at twice the size, and the kinship stays visible.',
      },
      {
        title: 'Saturation of the field',
        fn: 'saturationReady',
        file: ENGINE,
        formula: 'saturationReady',
        also: [{ fn: 'fieldEntropy', file: ENGINE }],
        body: 'Where two lineages meet, the one with more neighbours wins. The field is saturated when fill reaches 95 percent, or when entropy is already near its maximum.',
      },
      {
        title: 'Erasure by lineage',
        fn: 'fadeDigit',
        file: ENGINE,
        formula: 'fadeDigit',
        body: 'Collapse starts from the oldest cells and spreads along connected runs. After a short silence, the cycle begins again from another seed.',
      },
    ],
  },
}
