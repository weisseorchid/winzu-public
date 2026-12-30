import type { ResolvedHow } from './how'

export function StudyHow({
  heading,
  how,
}: {
  heading: string
  how: ResolvedHow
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
            <p className="study-how__fn">
              <a href={entry.href} rel="noreferrer">
                <code>{entry.fn}</code>
              </a>
              {entry.also?.map((item) => (
                <a key={item.fn} href={item.href} rel="noreferrer">
                  <code>{item.fn}</code>
                </a>
              ))}
            </p>
            {entry.formula ? (
              <p className="study-how__formula">{entry.formula}</p>
            ) : null}
            <p className="study-how__body">{entry.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
