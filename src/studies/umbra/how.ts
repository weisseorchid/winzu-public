import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/umbra/engine.ts'
const SOUND = 'src/studies/umbra/sound.ts'

export const umbraHow: LocalizedHow = {
  es: {
    lead: 'LUMEN y UMBRA orbitan el mismo centro en sentidos opuestos. Al alinearse, la cobertura de LUMEN oscurece el fondo.',
    entries: [
      {
        title: 'Órbitas opuestas',
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'orbitPoint',
        body: 'Los dos cuerpos se cruzan una y otra vez. Giran en sentidos contrarios, y el tiempo entre alineaciones es el periodo de 78 s.',
      },
      {
        title: 'Un anillo de 1 px',
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'umbraCoverage',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'En la alineación queda un anillo fino alrededor de LUMEN. La cobertura es el área en que se solapan los dos discos, y UMBRA es 1 px más pequeño.',
      },
      {
        title: 'El fondo se hace noche',
        fn: 'stepWorld',
        file: ENGINE,
        formula: 'stepWorld',
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'El fondo pasa del marfil a la noche conforme avanza el eclipse. La oscuridad sigue a la cobertura con un retraso suave; si el sonido está activo, el tono se apaga con ella.',
      },
      {
        title: 'El anillo se mantiene',
        fn: 'stepLock',
        file: ENGINE,
        formula: 'stepLock',
        body: 'En el máximo, el anillo permanece parejo. Cuando los centros casi coinciden, UMBRA se acerca a LUMEN, se queda un momento y luego se suelta.',
      },
    ],
  },
  en: {
    lead: 'LUMEN and UMBRA orbit the same centre in opposite directions. When they align, LUMEN’s coverage darkens the field.',
    entries: [
      {
        title: 'Opposite orbits',
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'orbitPoint',
        body: 'The two bodies cross again and again. They turn in opposite directions, and the time between alignments is the 78 s period.',
      },
      {
        title: 'A 1 px ring',
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'umbraCoverage',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'At alignment a thin ring remains around LUMEN. Coverage is the area where the two discs overlap, and UMBRA is 1 px smaller.',
      },
      {
        title: 'The field becomes night',
        fn: 'stepWorld',
        file: ENGINE,
        formula: 'stepWorld',
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'The field moves from ivory to night as the eclipse advances. Darkness follows coverage with a soft lag; if sound is on, the tone darkens with it.',
      },
      {
        title: 'The ring holds',
        fn: 'stepLock',
        file: ENGINE,
        formula: 'stepLock',
        body: 'At the peak, the ring stays even. When the centres nearly coincide, UMBRA eases onto LUMEN, holds for a moment, and then releases.',
      },
    ],
  },
}
