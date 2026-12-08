import type { ReactElement, ReactNode } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { isLegalId, readLegal } from '../content/legal/loadLegal'
import { slugHeading } from '../content/legal/parseLegal'
import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import { useRoute } from '../routing/useRoute'
import './LegalPage.css'

function flattenText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(flattenText).join('')
  if (typeof node === 'object' && 'props' in node) {
    return flattenText(
      (node as ReactElement<{ children?: ReactNode }>).props.children,
    )
  }
  return ''
}

function formatUpdated(iso: string, locale: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const tag = locale.startsWith('es') ? 'es-ES' : 'en-GB'
  return new Intl.DateTimeFormat(tag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function LegalPage() {
  const route = useRoute()
  const { t, locale } = useMessages()
  if (!isLegalId(route)) return null
  const doc = readLegal(locale, route)
  const seen = new Map<string, number>()

  function headingId(depth: 2 | 3, children: ReactNode) {
    const text = flattenText(children)
    const key = `${depth}:${text}`
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    const match = doc.headings.filter(
      (heading) => heading.depth === depth && heading.text === text,
    )
    return match[n]?.id ?? slugHeading(text)
  }

  return (
    <article className="shell legal-page">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {doc.title}
        </h1>
        <p className="legal-page__updated">
          {t('legal.updated')} {formatUpdated(doc.updated, locale)}
        </p>
      </header>
      <div className="legal-body">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            h2({ children }) {
              return <h2 id={headingId(2, children)}>{children}</h2>
            },
            h3({ children }) {
              return <h3 id={headingId(3, children)}>{children}</h3>
            },
            a({ href, children }) {
              const hash = href?.startsWith('#') ? href.slice(1) : ''
              if (hash && isLegalId(hash)) {
                return (
                  <a href={routePath(hash, locale)} onClick={onInternalLink}>
                    {children}
                  </a>
                )
              }
              const external = Boolean(href && /^https?:/i.test(href))
              return (
                <a
                  href={href}
                  {...(external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {children}
                </a>
              )
            },
          }}
        >
          {doc.body}
        </Markdown>
      </div>
    </article>
  )
}
