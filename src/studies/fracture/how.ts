import type { LocalizedHow } from '../how'

const ENGINE = 'src/studies/fracture/engine.ts'

export const fractureHow: LocalizedHow = {
  es: {
    lead: 'Un cristal en reposo acumula tensión bajo el dedo. Al romperse, las grietas salen del golpe, se ramifican y luego el paño se recompone.',
    entries: [
      {
        title: 'La tensión se acumula',
        fn: 'accumulateStress',
        file: ENGINE,
        formula: 'accumulateStress',
        body: 'Mientras el dedo permanece, la tensión crece en el punto de contacto. Un toque breve deja un golpe pequeño; una pulsación larga, o el umbral de medio segundo, rompe el cristal con más energía.',
      },
      {
        title: 'Grietas que se frenan',
        fn: 'radialEnergy',
        file: ENGINE,
        formula: 'radialEnergy',
        body: 'Del impacto salen entre cinco y doce radios. Avanzan deprisa y se frenan porque la energía decae con la distancia recorrida, hasta que la punta se detiene.',
      },
      {
        title: 'Ramas y encuentros',
        fn: 'branchAngle',
        file: ENGINE,
        formula: 'branchAngle',
        also: [{ fn: 'hitsCrack', file: ENGINE }],
        body: 'Si la punta aún lleva energía bastante, puede abrirse en una rama de quince a treinta grados. Si cruza una grieta ya trazada, se detiene en el encuentro.',
      },
      {
        title: 'Anillos y cura',
        fn: 'healAlpha',
        file: ENGINE,
        formula: 'healAlpha',
        body: 'Cuando los radios se paran, unos arcos cierran la tela de araña entre vecinos. Después de unos segundos el trazo se desvanece y el cristal vuelve a estar entero.',
      },
    ],
  },
  en: {
    lead: 'A pane at rest gathers tension under the finger. When it breaks, cracks leave the impact, branch, and then the pane mends.',
    entries: [
      {
        title: 'Tension accumulates',
        fn: 'accumulateStress',
        file: ENGINE,
        formula: 'accumulateStress',
        body: 'While the finger stays down, tension grows at the contact point. A brief tap leaves a small blow; a long press, or the half-second threshold, breaks the glass with more energy.',
      },
      {
        title: 'Cracks that slow',
        fn: 'radialEnergy',
        file: ENGINE,
        formula: 'radialEnergy',
        body: 'Five to twelve radials leave the impact. They run fast and then slow because energy decays with the distance travelled, until the tip comes to rest.',
      },
      {
        title: 'Branches and meetings',
        fn: 'branchAngle',
        file: ENGINE,
        formula: 'branchAngle',
        also: [{ fn: 'hitsCrack', file: ENGINE }],
        body: 'If the tip still carries enough energy, it may open a branch of fifteen to thirty degrees. If it crosses a crack already drawn, it stops at the meeting.',
      },
      {
        title: 'Rings and healing',
        fn: 'healAlpha',
        file: ENGINE,
        formula: 'healAlpha',
        body: 'When the radials stop, arcs close the spiderweb between neighbours. After a few seconds the trace fades and the pane is whole again.',
      },
    ],
  },
}
