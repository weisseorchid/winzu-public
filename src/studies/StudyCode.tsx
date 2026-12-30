import { useId, useState, type KeyboardEvent } from 'react'

export type StudyExcerpt = {
  path: string
  file: string
  href: string
  html: string
}

export function StudyCode({
  files,
  sourceLabel,
  tabListLabel,
}: {
  files: readonly StudyExcerpt[]
  sourceLabel: string
  tabListLabel: string
}) {
  const tabBase = useId()
  const [active, setActive] = useState(0)
  const current = files[active] ?? files[0]
  if (!current) return null

  const select = (index: number) => {
    const next = (index + files.length) % files.length
    setActive(next)
    const tab = document.getElementById(`${tabBase}-${next}`)
    tab?.focus()
  }

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      select(active + 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      select(active - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      select(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      select(files.length - 1)
    }
  }

  return (
    <div className="study-code">
      <div className="study-code__bar">
        {files.length > 1 ? (
          <div
            className="study-code__tabs"
            role="tablist"
            aria-label={tabListLabel}
          >
            {files.map((file, index) => {
              const selected = index === active
              return (
                <button
                  key={file.path}
                  type="button"
                  role="tab"
                  id={`${tabBase}-${index}`}
                  className="study-code__tab"
                  aria-selected={selected}
                  aria-controls={`${tabBase}-panel-${index}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(index)}
                  onKeyDown={onTabKey}
                >
                  {file.file}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="study-code__file">{current.file}</p>
        )}
        <a
          className="study-code__github"
          href={current.href}
          rel="noreferrer"
          aria-label={sourceLabel}
          title={sourceLabel}
        >
          <GitHubIcon />
        </a>
      </div>
      {files.map((file, index) => (
        <div
          key={file.path}
          className="study-code__panel"
          role={files.length > 1 ? 'tabpanel' : undefined}
          id={`${tabBase}-panel-${index}`}
          aria-labelledby={files.length > 1 ? `${tabBase}-${index}` : undefined}
          hidden={index !== active}
        >
          <div
            className="study-code__body"
            dangerouslySetInnerHTML={{ __html: file.html }}
          />
        </div>
      ))}
    </div>
  )
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  )
}
