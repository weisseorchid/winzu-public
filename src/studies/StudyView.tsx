import type { ReactNode } from 'react'
import { ExternalText } from '../components/ExternalText'
import { onInternalLink } from '../routing/navigate'
import { BackIcon } from './StudyIcons'
import './StudyView.css'

export function StudyView({
  backHref,
  backLabel,
  title,
  numberLabel,
  numberShort,
  medium,
  dimensions,
  compactLine,
  aboutLabel,
  soWhat,
  excerpt,
  viewCodeLabel,
  sourceHref,
  sourceLabel,
  toolbar,
  children,
}: {
  backHref: string
  backLabel: string
  title: string
  numberLabel: string
  numberShort: string
  medium: string
  dimensions: string
  compactLine: string
  aboutLabel: string
  soWhat: string
  excerpt: string
  viewCodeLabel: string
  sourceHref: string
  sourceLabel: string
  toolbar?: ReactNode
  children: ReactNode
}) {
  return (
    <article className="study-view">
      <div className="study-view__hero">
        <div className="study-view__stage">
          <a
            className="study-icon study-icon--back"
            href={backHref}
            aria-label={backLabel}
            title={backLabel}
            onClick={onInternalLink}
          >
            <BackIcon />
          </a>
          {toolbar ? <div className="study-view__tools">{toolbar}</div> : null}
          {children}
        </div>
        <div className="study-cartela">
          <h1 id="page-title" className="study-cartela__title" tabIndex={-1}>
            {title}
            <span className="study-cartela__number-inline">
              {' '}
              · {numberShort}
            </span>
          </h1>
          <p className="study-cartela__number">{numberLabel}</p>
          <p className="study-cartela__medium">{medium}</p>
          <p className="study-cartela__dimensions">{dimensions}</p>
          <p className="study-cartela__compact">{compactLine}</p>
        </div>
      </div>
      <section className="study-notes">
        <div className="study-notes__about">
          <p className="study-notes__label">{aboutLabel}</p>
          <p className="study-notes__text">{soWhat}</p>
        </div>
        <div className="study-notes__code study-notes__code--wide">
          <pre className="study-notes__excerpt">
            <code>{excerpt}</code>
          </pre>
          <p className="study-notes__source">
            <a href={sourceHref} rel="noreferrer">
              <ExternalText>{sourceLabel}</ExternalText>
            </a>
          </p>
        </div>
        <details className="study-notes__code study-notes__code--narrow">
          <summary>{viewCodeLabel}</summary>
          <pre className="study-notes__excerpt">
            <code>{excerpt}</code>
          </pre>
          <p className="study-notes__source">
            <a href={sourceHref} rel="noreferrer">
              <ExternalText>{sourceLabel}</ExternalText>
            </a>
          </p>
        </details>
      </section>
    </article>
  )
}
