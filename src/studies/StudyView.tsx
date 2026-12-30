import type { ReactNode } from 'react'
import { onInternalLink } from '../routing/navigate'
import { BackIcon } from './StudyIcons'
import { StudyCode, type StudyExcerpt } from './StudyCode'
import type { StudyPoem } from './registry'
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
  poem,
  excerpts,
  viewCodeLabel,
  sourceLabel,
  codeFilesLabel,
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
  soWhat?: string
  poem?: StudyPoem
  excerpts: readonly StudyExcerpt[]
  viewCodeLabel: string
  sourceLabel: string
  codeFilesLabel: string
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
      <section
        className={poem ? 'study-notes study-notes--poem' : 'study-notes'}
        aria-label={poem ? aboutLabel : undefined}
      >
        <div className="study-notes__about">
          {poem ? (
            <div className="study-poem">
              {poem.map((stanza) => (
                <p className="study-poem__stanza" key={stanza.join('\n')}>
                  {stanza.map((line) => (
                    <span className="study-poem__line" key={line}>
                      {line}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          ) : (
            <>
              <p className="study-notes__label">{aboutLabel}</p>
              <p className="study-notes__text">{soWhat}</p>
            </>
          )}
        </div>
        <div className="study-notes__code study-notes__code--wide">
          <StudyCode
            files={excerpts}
            sourceLabel={sourceLabel}
            tabListLabel={codeFilesLabel}
          />
        </div>
        <details className="study-notes__code study-notes__code--narrow">
          <summary>{viewCodeLabel}</summary>
          <StudyCode
            files={excerpts}
            sourceLabel={sourceLabel}
            tabListLabel={codeFilesLabel}
          />
        </details>
      </section>
    </article>
  )
}
