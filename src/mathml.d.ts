import type { HTMLAttributes } from 'react'

type MathProps = HTMLAttributes<MathMLElement> & {
  display?: 'block' | 'inline'
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      math: MathProps
      mrow: HTMLAttributes<MathMLElement>
      mi: HTMLAttributes<MathMLElement> & { mathvariant?: string }
      mo: HTMLAttributes<MathMLElement>
      mn: HTMLAttributes<MathMLElement>
      mfrac: HTMLAttributes<MathMLElement>
      msub: HTMLAttributes<MathMLElement>
      msup: HTMLAttributes<MathMLElement>
      mspace: HTMLAttributes<MathMLElement> & { width?: string }
      mtext: HTMLAttributes<MathMLElement>
    }
  }
}
