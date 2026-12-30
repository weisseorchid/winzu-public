import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/umbra/engine.ts'
const SOUND = 'src/studies/umbra/sound.ts'

export const umbraHow: LocalizedHow = {
  es: {
    lead: 'LUMEN y UMBRA orbitan el mismo centro en sentidos opuestos. El eclipse no tapa un objeto: la cobertura de LUMEN oscurece el fondo y, si está activo, el sonido.',
    entries: [
      {
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'T = 2π / (ω₁ + ω₂) = 78 s',
        body: 'Cada cuerpo está en (0,38 cos θ, 0,38 sin θ), con θ = ω t + φ. LUMEN gira con ω = 2π/172. UMBRA gira al revés con ω = 2π/78 − 2π/172. El periodo sinódico es 78 s: cada 78 segundos vuelven a alinearse.',
      },
      {
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'cobertura = área de intersección / área de LUMEN',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'circleIntersectionArea calcula el área exacta de los dos discos. El resultado se normaliza para que el máximo valga 1. UMBRA es 1 px más pequeño que LUMEN, así en la alineación queda un anillo de 1 px.',
      },
      {
        fn: 'stepWorld',
        file: ENGINE,
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'La noche sigue a la cobertura con un suavizado: el destino es smoothstep(0,02, 0,98, cobertura), y el valor actual se acerca con constante 1,35 s. Ese valor mezcla el marfil con el negro del fondo. En el sonido, applyCoverage baja el filtro de 1600 Hz a 160 Hz con la cobertura al cuadrado, apaga el bordón y deja subir un armónico de 165 Hz hacia la mitad del eclipse.',
      },
      {
        fn: 'stepLock',
        file: ENGINE,
        body: 'Si los centros quedan a 1,5 px o menos, UMBRA se acerca a LUMEN en 0,4 s, se mantiene 3,5 s y se suelta en 3 s. Así el anillo permanece parejo mientras dura el máximo.',
      },
    ],
  },
  en: {
    lead: 'LUMEN and UMBRA orbit the same centre in opposite directions. The eclipse does not cover an object: LUMEN’s coverage darkens the field and, if it is on, the sound.',
    entries: [
      {
        fn: 'orbitPoint',
        file: ENGINE,
        formula: 'T = 2π / (ω₁ + ω₂) = 78 s',
        body: 'Each body sits at (0.38 cos θ, 0.38 sin θ), with θ = ω t + φ. LUMEN turns at ω = 2π/172. UMBRA turns the other way at ω = 2π/78 − 2π/172. The synodic period is 78 s: every 78 seconds they align again.',
      },
      {
        fn: 'umbraCoverage',
        file: ENGINE,
        formula: 'coverage = intersection area / LUMEN area',
        also: [{ fn: 'circleIntersectionArea', file: ENGINE }],
        body: 'circleIntersectionArea computes the exact area of the two discs. The result is normalised so the maximum is 1. UMBRA is 1 px smaller than LUMEN, so a 1 px ring remains at alignment.',
      },
      {
        fn: 'stepWorld',
        file: ENGINE,
        also: [{ fn: 'applyCoverage', file: SOUND }],
        body: 'Night follows coverage with a lag: the target is smoothstep(0.02, 0.98, coverage), and the current value approaches it with a 1.35 s time constant. That value mixes ivory with the black of the field. In the sound, applyCoverage lowers the filter from 1600 Hz to 160 Hz with coverage squared, quiets the drone, and lets a 165 Hz harmonic rise toward mid-eclipse.',
      },
      {
        fn: 'stepLock',
        file: ENGINE,
        body: 'If the centres come within 1.5 px, UMBRA eases onto LUMEN in 0.4 s, holds for 3.5 s, and releases over 3 s. The ring stays even while the peak lasts.',
      },
    ],
  },
}
