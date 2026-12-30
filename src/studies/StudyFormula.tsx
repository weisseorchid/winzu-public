import type { Locale } from '../routes/manifest'

export function StudyFormula({ id, locale }: { id: string; locale: Locale }) {
  return (
    <div className="study-how__formula">
      <MathBody id={id} locale={locale} />
    </div>
  )
}

function MathBody({ id, locale }: { id: string; locale: Locale }) {
  switch (id) {
    case 'steerBrush':
      return (
        <math display="block">
          <mrow>
            <mi>x</mi>
            <mo>=</mo>
            <msub>
              <mi>c</mi>
              <mi>x</mi>
            </msub>
            <mo>+</mo>
            <mi>r</mi>
            <mi>cos</mi>
            <mi>θ</mi>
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
            <mo>(</mo>
            <mn>0.86</mn>
            <mo>+</mo>
            <mn>0.2</mn>
            <mi>p</mi>
            <mo>)</mo>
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
            <mi>sin</mi>
            <mo>(</mo>
            <mn>0.28</mn>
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
            <mi>x</mi>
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
            <mi>t</mi>
            <mo>+</mo>
            <mi>q</mi>
            <mi>u</mi>
            <mo>·</mo>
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
                    <mi>sin</mi>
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
            <mtext>&#xA0;s</mtext>
          </mrow>
        </math>
      )
    case 'umbraCoverage':
      return (
        <math display="block">
          <mrow>
            <mi>{locale === 'es' ? 'c' : 'c'}</mi>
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
    case 'stepLock':
      return (
        <math display="block">
          <mrow>
            <mi>d</mi>
            <mo>≤</mo>
            <mn>1.5</mn>
            <mtext>&#xA0;px</mtext>
          </mrow>
        </math>
      )
    default:
      throw new Error(`Unknown formula ${id}`)
  }
}
