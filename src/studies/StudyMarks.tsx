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
          d="M5.4 17.4c2.2-5.4 4.1-8.6 6.2-10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M12.2 17.8c1.9-4.6 3.7-7.4 5.8-8.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  if (id === 'tidal') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M3.8 15.6c2.6-5.4 4.9-5.4 7.5 0s4.9 5.4 7.9 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M3.8 9.4c2.6-3.8 4.9-3.8 7.5 0s4.9 3.8 7.9 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="12"
        r="8.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="12" r="7.25" fill="currentColor" />
    </svg>
  )
}
