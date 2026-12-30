import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/umbra/engine.ts'
const SOUND = 'src/studies/umbra/sound.ts'

export const umbraHow: LocalizedHow = {
  es: {
    lead: 'LUMEN y UMBRA giran en sentidos opuestos alrededor del mismo centro. Cuanto más se tapa la luz, más oscuro se vuelve todo.',
    entries: [
      {
        title: 'Órbitas opuestas',
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'orbitPoint',
        body: 'Los dos cuerpos se encuentran cada 78\u00a0segundos. Como giran en sentidos contrarios, sus velocidades se suman, y al ser distintas cada encuentro ocurre en un punto diferente.',
      },
      {
        title: 'Un anillo de 1\u00a0px',
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'umbraCoverage',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'En la alineación queda un anillo fino de luz alrededor de UMBRA, porque su radio es un píxel menor que el de LUMEN. La cobertura mide qué parte del disco blanco queda oculta.',
      },
      {
        title: 'El fondo se hace noche',
        fn: 'stepWorld',
        file: ENGINE,
        formula: 'stepWorld',
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'El fondo pasa del marfil a la noche a medida que avanza el eclipse. La oscuridad persigue a la cobertura con un ligero retraso y, si el sonido está activo, un filtro va apagando sus tonos agudos.',
      },
      {
        title: 'El anillo se mantiene',
        fn: 'stepLock',
        file: ENGINE,
        formula: 'stepLock',
        body: 'En el máximo, el anillo se ve uniforme durante unos segundos. Cuando los centros casi coinciden, UMBRA se acopla suavemente al centro de LUMEN y después vuelve a su órbita.',
      },
    ],
  },
  en: {
    lead: 'LUMEN and UMBRA turn in opposite directions around the same centre. The more the light is covered, the darker everything becomes.',
    entries: [
      {
        title: 'Opposite orbits',
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'orbitPoint',
        body: 'The two bodies meet every 78\u00a0seconds. Because they turn in opposite directions, their speeds add, and because those speeds differ each meeting happens at a different point.',
      },
      {
        title: 'A 1\u00a0px ring',
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'umbraCoverage',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'At alignment a thin ring of light remains around UMBRA, because its radius is one pixel smaller than LUMEN’s. Coverage measures how much of the white disc is hidden.',
      },
      {
        title: 'The field becomes night',
        fn: 'stepWorld',
        file: ENGINE,
        formula: 'stepWorld',
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'The field moves from ivory to night as the eclipse advances. Darkness follows coverage with a slight lag and, if sound is on, a filter gradually quiets its high tones.',
      },
      {
        title: 'The ring holds',
        fn: 'stepLock',
        file: ENGINE,
        formula: 'stepLock',
        body: 'At the peak, the ring looks even for a few seconds. When the centres nearly coincide, UMBRA eases onto LUMEN’s centre and then returns to its orbit.',
      },
    ],
  },
}
