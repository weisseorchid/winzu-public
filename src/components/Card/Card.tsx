import type { HTMLAttributes, ReactNode } from 'react'
import './Card.css'

type CardElement = 'article' | 'div' | 'section'

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: CardElement
  children: ReactNode
}

export function Card({ as: Element = 'div', className, ...props }: CardProps) {
  return (
    <Element
      {...props}
      className={['card', className].filter(Boolean).join(' ')}
    />
  )
}
