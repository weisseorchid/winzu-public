import type { Locale } from '../routes/manifest'

const DOT = '·'
const APPLY = '\u2061'

export function StudyFormula({ id }: { id: string; locale: Locale }) {
  return (
    <div className="study-how__formula">
      <MathBody id={id} />
    </div>
  )
}

function MathBody({ id }: { id: string }) {
  switch (id) {
    case 'steerBrush':
      return (
        <math display="block">
          <mrow>
            <mi>θ</mi>
            <mo>←</mo>
            <mi>θ</mi>
            <mo>+</mo>
            <mi>ω</mi>
            <mo>{APPLY}</mo>
            <mo>(</mo>
            <mi>φ</mi>
            <mo>)</mo>
            <mo>{DOT}</mo>
            <mi>Δt</mi>
          </mrow>
        </math>
      )
    case 'stepBristles':
      return (
        <math display="block">
          <mrow>
            <mi>a</mi>
            <mo>=</mo>
            <mi>k</mi>
            <mo>{DOT}</mo>
            <mo>(</mo>
            <msub>
              <mi>x</mi>
              <mn>0</mn>
            </msub>
            <mo>−</mo>
            <mi>x</mi>
            <mo>)</mo>
            <mo>−</mo>
            <mi>c</mi>
            <mo>{DOT}</mo>
            <mi>v</mi>
          </mrow>
        </math>
      )
    case 'stampBrush':
      return (
        <math display="block">
          <mrow>
            <mi>w</mi>
            <mo>=</mo>
            <msub>
              <mi>w</mi>
              <mn>0</mn>
            </msub>
            <mo>{DOT}</mo>
            <mo>(</mo>
            <mn>0.86</mn>
            <mo>+</mo>
            <mn>0.2</mn>
            <mo>{DOT}</mo>
            <mi>p</mi>
            <mo>)</mo>
            <mo>{DOT}</mo>
            <mi>ℓ</mi>
          </mrow>
        </math>
      )
    case 'fadeInk':
      return (
        <math display="block">
          <mrow>
            <mi>α</mi>
            <mo>←</mo>
            <mi>α</mi>
            <mo>{DOT}</mo>
            <mo>(</mo>
            <mn>1</mn>
            <mo>−</mo>
            <mn>0.017</mn>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'curvature':
      return (
        <math display="block">
          <mrow>
            <mi>k</mi>
            <mo>(</mo>
            <mi>t</mi>
            <mo>)</mo>
            <mo>=</mo>
            <mn>1.18</mn>
            <mo>+</mo>
            <mn>0.34</mn>
            <mo>{DOT}</mo>
            <mi mathvariant="normal">sin</mi>
            <mo>{APPLY}</mo>
            <mo>(</mo>
            <mn>0.28</mn>
            <mo>{DOT}</mo>
            <mi>t</mi>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'surfaceZ':
      return (
        <math display="block">
          <mrow>
            <mi>z</mi>
            <mo>=</mo>
            <mi>k</mi>
            <mo>{DOT}</mo>
            <mi>x</mi>
            <mo>{DOT}</mo>
            <mi>y</mi>
          </mrow>
        </math>
      )
    case 'wirePhase':
      return (
        <math display="block">
          <mrow>
            <mi>φ</mi>
            <mo>=</mo>
            <mi>ω</mi>
            <mo>{DOT}</mo>
            <mi>t</mi>
            <mo>+</mo>
            <mi>q</mi>
            <mo>{DOT}</mo>
            <mi>u</mi>
            <mo>{DOT}</mo>
            <mn>2</mn>
            <mi>π</mi>
          </mrow>
        </math>
      )
    case 'crest':
      return (
        <math display="block">
          <mrow>
            <mi>c</mi>
            <mo>(</mo>
            <mi>φ</mi>
            <mo>)</mo>
            <mo>=</mo>
            <msup>
              <mrow>
                <mo>(</mo>
                <mfrac>
                  <mrow>
                    <mn>1</mn>
                    <mo>+</mo>
                    <mi mathvariant="normal">sin</mi>
                    <mspace width="0.2em" />
                    <mi>φ</mi>
                  </mrow>
                  <mn>2</mn>
                </mfrac>
                <mo>)</mo>
              </mrow>
              <mn>4</mn>
            </msup>
          </mrow>
        </math>
      )
    case 'orbitPoint':
      return (
        <math display="block">
          <mrow>
            <mi>T</mi>
            <mo>=</mo>
            <mfrac>
              <mrow>
                <mn>2</mn>
                <mi>π</mi>
              </mrow>
              <mrow>
                <msub>
                  <mi>ω</mi>
                  <mn>1</mn>
                </msub>
                <mo>+</mo>
                <msub>
                  <mi>ω</mi>
                  <mn>2</mn>
                </msub>
              </mrow>
            </mfrac>
            <mo>=</mo>
            <mn>78</mn>
            <mtext>{'\u00A0'}s</mtext>
          </mrow>
        </math>
      )
    case 'umbraCoverage':
      return (
        <math display="block">
          <mrow>
            <mi>c</mi>
            <mo>=</mo>
            <mfrac>
              <msub>
                <mi>A</mi>
                <mo>∩</mo>
              </msub>
              <msub>
                <mi>A</mi>
                <mi>L</mi>
              </msub>
            </mfrac>
          </mrow>
        </math>
      )
    case 'stepWorld':
      return (
        <math display="block">
          <mrow>
            <mi>n</mi>
            <mo>←</mo>
            <mi>n</mi>
            <mo>+</mo>
            <mo>(</mo>
            <msup>
              <mi>n</mi>
              <mo>*</mo>
            </msup>
            <mo>−</mo>
            <mi>n</mi>
            <mo>)</mo>
            <mo>{DOT}</mo>
            <mo>(</mo>
            <mn>1</mn>
            <mo>−</mo>
            <msup>
              <mi>e</mi>
              <mrow>
                <mo>−</mo>
                <mi>Δt</mi>
                <mo>/</mo>
                <mi>τ</mi>
              </mrow>
            </msup>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'accumulateStress':
      return (
        <math display="block">
          <mrow>
            <mi>σ</mi>
            <mo>=</mo>
            <mi mathvariant="normal">min</mi>
            <mo>{APPLY}</mo>
            <mo>(</mo>
            <mn>1</mn>
            <mo>,</mo>
            <mfrac>
              <mi>t</mi>
              <mi>T</mi>
            </mfrac>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'radialEnergy':
      return (
        <math display="block">
          <mrow>
            <mi>E</mi>
            <mo>(</mo>
            <mi>s</mi>
            <mo>)</mo>
            <mo>=</mo>
            <msub>
              <mi>E</mi>
              <mn>0</mn>
            </msub>
            <mo>{DOT}</mo>
            <msup>
              <mi>e</mi>
              <mrow>
                <mo>−</mo>
                <mi>λ</mi>
                <mi>s</mi>
              </mrow>
            </msup>
          </mrow>
        </math>
      )
    case 'branchAngle':
      return (
        <math display="block">
          <mrow>
            <mi>φ</mi>
            <mo>∈</mo>
            <mo>[</mo>
            <mn>15</mn>
            <mo>°</mo>
            <mo>,</mo>
            <mn>30</mn>
            <mo>°</mo>
            <mo>]</mo>
          </mrow>
        </math>
      )
    case 'healAlpha':
      return (
        <math display="block">
          <mrow>
            <mi>α</mi>
            <mo>=</mo>
            <mi mathvariant="normal">max</mi>
            <mo>{APPLY}</mo>
            <mo>(</mo>
            <mn>0</mn>
            <mo>,</mo>
            <mn>1</mn>
            <mo>−</mo>
            <mfrac>
              <mrow>
                <mi>t</mi>
                <mo>−</mo>
                <msub>
                  <mi>t</mi>
                  <mi>w</mi>
                </msub>
              </mrow>
              <msub>
                <mi>T</mi>
                <mi>h</mi>
              </msub>
            </mfrac>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'birthProbability':
      return (
        <math display="block">
          <mrow>
            <mi>P</mi>
            <mo>=</mo>
            <mi>f</mi>
            <mo>{APPLY}</mo>
            <mo>(</mo>
            <mi>ρ</mi>
            <mo>,</mo>
            <mi>φ</mi>
            <mo>,</mo>
            <mi>n</mi>
            <mo>,</mo>
            <mi>a</mi>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'mutateBit':
      return (
        <math display="block">
          <mrow>
            <msup>
              <mi>b</mi>
              <mo>′</mo>
            </msup>
            <mo>=</mo>
            <mi>b</mi>
            <mo>⊕</mo>
            <mn>1</mn>
            <mtext>{'\u00A0'}</mtext>
            <mi mathvariant="normal">if</mi>
            <mtext>{'\u00A0'}</mtext>
            <mi>u</mi>
            <mo>&lt;</mo>
            <mi>μ</mi>
          </mrow>
        </math>
      )
    case 'attractorWeight':
      return (
        <math display="block">
          <mrow>
            <mi>a</mi>
            <mo>(</mo>
            <mi>d</mi>
            <mo>)</mo>
            <mo>=</mo>
            <msup>
              <mi>e</mi>
              <mrow>
                <mo>−</mo>
                <mfrac>
                  <mn>1</mn>
                  <mn>2</mn>
                </mfrac>
                <msup>
                  <mrow>
                    <mo>(</mo>
                    <mi>d</mi>
                    <mo>/</mo>
                    <mi>R</mi>
                    <mo>)</mo>
                  </mrow>
                  <mn>2</mn>
                </msup>
              </mrow>
            </msup>
          </mrow>
        </math>
      )
    case 'fadeDigit':
      return (
        <math display="block">
          <mrow>
            <mi>ι</mi>
            <mo>←</mo>
            <mi>ι</mi>
            <mo>{DOT}</mo>
            <mo>(</mo>
            <mn>1</mn>
            <mo>−</mo>
            <mi>λ</mi>
            <mo>)</mo>
          </mrow>
        </math>
      )
    case 'stepLock':
      return (
        <math display="block">
          <mrow>
            <mi>d</mi>
            <mo>≤</mo>
            <mn>1.5</mn>
            <mtext>{'\u00A0'}px</mtext>
          </mrow>
        </math>
      )
    default:
      throw new Error(`Unknown formula ${id}`)
  }
}
