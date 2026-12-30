import type { Locale } from '../routes/manifest'
import type { ResolvedHow } from './how'
import { StudyFormula } from './StudyFormula'

export function StudyHow({
  heading,
  how,
  locale,
}: {
  heading: string
  how: ResolvedHow
  locale: Locale
}) {
  return (
    <section className="study-how" aria-labelledby="study-how-heading">
      <h2 id="study-how-heading" className="study-how__heading">
        {heading}
      </h2>
      <p className="study-how__lead">{how.lead}</p>
      <ol className="study-how__entries">
        {how.entries.map((entry) => (
          <li className="study-how__entry" key={entry.fn}>
            <div className="study-how__head">
              <h3 className="study-how__title">{entry.title}</h3>
              <p className="study-how__fn">
                <a
                  className="study-how__link"
                  href={entry.href}
                  rel="noreferrer"
                >
                  <code>{entry.fn}</code>
                </a>
                {entry.also?.map((item) => (
                  <a
                    className="study-how__link"
                    key={item.fn}
                    href={item.href}
                    rel="noreferrer"
                  >
                    <code>{item.fn}</code>
                  </a>
                ))}
              </p>
            </div>
            <StudyFormula id={entry.formula} locale={locale} />
            <p className="study-how__body">{entry.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
