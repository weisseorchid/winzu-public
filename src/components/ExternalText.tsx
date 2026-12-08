/** Last word and the external-link arrow stay on one line. */
export function ExternalText({
  children,
  note,
}: {
  children: string
  note?: string
}) {
  const words = children.split(' ')
  const last = words.pop() ?? ''
  const lead = words.join(' ')

  return (
    <>
      {lead ? `${lead} ` : null}
      <span className="ext-keep">
        {last}
        <span className="ext-arrow" aria-hidden="true">
          ↗
        </span>
      </span>
      {note ? <span className="visually-hidden"> {note}</span> : null}
    </>
  )
}
