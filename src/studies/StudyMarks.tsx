import type { Locale } from '../routes/manifest'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import { studies, studyTitle, type StudyId } from './registry'

export function StudyMarks({ locale }: { locale: Locale }) {
  return (
    <ul className="pj-studies">
      {studies.map((study) => {
        const title = studyTitle(study, locale)
        return (
          <li key={study.id}>
            <a
              className="pj-study"
              href={routePath(study.route, locale)}
              aria-label={title}
              title={title}
              onClick={onInternalLink}
            >
              <StudyMark id={study.id} />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function StudyMark({ id }: { id: StudyId }) {
  if (id === 'two-gestures') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M6.2 16.8c1.8-4.6 3.4-7.4 5.2-8.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M12.4 17.2c1.6-3.8 3.1-6.2 4.8-7.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  if (id === 'tidal') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M5 15.5c2.2-4.8 4.2-4.8 6.4 0s4.2 4.8 6.6 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M5 10.2c2.2-3.4 4.2-3.4 6.4 0s4.2 3.4 6.6 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="10" cy="12" r="5.1" fill="currentColor" opacity="0.28" />
      <circle cx="14.1" cy="12" r="5.1" fill="currentColor" />
    </svg>
  )
}
