import { Card } from '../components/Card/Card'
import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import { studiesCopy } from './copy'
import { studies, studyCaption, studyTitle } from './registry'
import './StudiesPage.css'

export function StudiesPage() {
  const { locale } = useMessages()
  const text = studiesCopy(locale)

  return (
    <article className="shell studies-page">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {text.title}
        </h1>
        <p className="doc-lede">{text.dek}</p>
      </header>
      <ol className="studies-list">
        {studies.map((study) => {
          const titleId = `study-${study.id}`
          return (
            <li key={study.id}>
              <Card
                as="article"
                className="study-card"
                aria-labelledby={titleId}
              >
                <p className="study-card__number">
                  {text.studyNumber(study.number)}
                </p>
                <h2 className="study-card__title" id={titleId}>
                  {studyTitle(study, locale)}
                </h2>
                <p className="study-card__caption">
                  {studyCaption(study, locale)}
                </p>
                <a
                  className="text-link btn--link-arrow"
                  href={routePath(study.route, locale)}
                  onClick={onInternalLink}
                >
                  {text.openStudy}
                  <span aria-hidden="true">→</span>
                </a>
              </Card>
            </li>
          )
        })}
      </ol>
    </article>
  )
}
