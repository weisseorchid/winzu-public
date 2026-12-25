import type { ReactNode } from 'react'
import { onInternalLink } from '../routing/navigate'
import './StudyView.css'

export function StudyView({
  backHref,
  backLabel,
  numberLabel,
  title,
  caption,
  toolbar,
  children,
}: {
  backHref: string
  backLabel: string
  numberLabel: string
  title: string
  caption: string
  toolbar?: ReactNode
  children: ReactNode
}) {
  return (
    <article className="study-view">
      <header className="study-view__chrome">
        <p className="study-view__back">
          <a href={backHref} onClick={onInternalLink}>
            <span aria-hidden="true">←</span>
            {backLabel}
          </a>
        </p>
        <div className="study-view__heading">
          <p className="study-view__number">{numberLabel}</p>
          <h1 id="page-title" className="study-view__title" tabIndex={-1}>
            {title}
          </h1>
          <p className="study-view__caption">{caption}</p>
        </div>
        {toolbar ? <div className="study-view__toolbar">{toolbar}</div> : null}
      </header>
      <div className="study-view__stage">{children}</div>
    </article>
  )
}
