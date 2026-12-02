import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import Markdown from 'react-markdown'
import { useTranslation } from 'react-i18next'
import remarkGfm from 'remark-gfm'
import { LanguageSwitch } from '../components/LanguageSwitch/LanguageSwitch'
import { isLegalId, loadLegal, type LegalId } from '../content/legal/loadLegal'
import {
  slugHeading,
  type LegalHeading,
  type ParsedLegal,
} from '../content/legal/parseLegal'
import type { Locale } from '../i18n'
import { closeLegalHash, hashLegalId, openLegalHash } from './legalHash'
import './LegalDialog.css'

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

const SPY_LINE = 48

/**
 * Heading that owns the reading line. The line sits near the top, then moves
 * down through the last screen so a short final section still becomes active.
 */
function currentHeadingId(
  scrollRoot: HTMLElement,
  headings: HTMLElement[],
): string {
  const rootRect = scrollRoot.getBoundingClientRect()
  const maxScroll = Math.max(
    0,
    scrollRoot.scrollHeight - scrollRoot.clientHeight,
  )
  const remaining = maxScroll - scrollRoot.scrollTop
  let markerOffset = SPY_LINE
  if (maxScroll > 8 && remaining < rootRect.height) {
    const progress = 1 - remaining / rootRect.height
    markerOffset = SPY_LINE + (rootRect.height - SPY_LINE) * progress
  }
  const marker = rootRect.top + markerOffset
  let current = headings[0].id
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= marker + 0.5) {
      current = heading.id
    } else {
      break
    }
  }
  return current
}

function scrollHeadingInto(scrollRoot: HTMLElement, heading: HTMLElement) {
  const pad = Number.parseFloat(getComputedStyle(scrollRoot).paddingTop) || 0
  const top =
    scrollRoot.scrollTop +
    heading.getBoundingClientRect().top -
    scrollRoot.getBoundingClientRect().top -
    pad
  scrollRoot.scrollTo({ top: Math.max(0, top) })
}

function revealTocChip(list: HTMLElement, id: string) {
  if (list.scrollWidth <= list.clientWidth + 1) return
  const button = list.querySelector<HTMLElement>(
    `[data-heading-id="${CSS.escape(id)}"]`,
  )
  if (!button) return
  const listRect = list.getBoundingClientRect()
  const buttonRect = button.getBoundingClientRect()
  const edge = 32
  let delta = 0
  if (buttonRect.left < listRect.left + edge) {
    delta = buttonRect.left - listRect.left - edge
  } else if (buttonRect.right > listRect.right - edge) {
    delta = buttonRect.right - listRect.right + edge
  } else {
    return
  }
  list.scrollTo({ left: list.scrollLeft + delta, behavior: 'auto' })
}

function formatUpdated(iso: string, locale: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const tag = locale.startsWith('es') ? 'es-ES' : 'en-GB'
  return new Intl.DateTimeFormat(tag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

const MarkdownBody = memo(function MarkdownBody({
  doc,
  onLegalLink,
  onHeadingLink,
}: {
  doc: ParsedLegal
  onLegalLink: (id: LegalId) => void
  onHeadingLink: (id: string) => void
}) {
  const idLookup = useMemo(() => {
    const counts = new Map<string, number>()
    const map = new Map<string, string>()
    for (const h of doc.headings) {
      const key = `${h.depth}:${h.text}`
      const n = counts.get(key) ?? 0
      counts.set(key, n + 1)
      map.set(`${key}:${n}`, h.id)
    }
    return map
  }, [doc.headings])

  const seen = new Map<string, number>()
  const headingId = (depth: 2 | 3, children: ReactNode) => {
    const text = flattenText(children)
    const key = `${depth}:${text}`
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    return idLookup.get(`${key}:${n}`) ?? slugHeading(text)
  }

  return (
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
          const hash = href?.startsWith('#') ? href.slice(1) : null
          if (hash && isLegalId(hash)) {
            return (
              <a
                href={`#${hash}`}
                onClick={(e) => {
                  e.preventDefault()
                  onLegalLink(hash)
                }}
              >
                {children}
              </a>
            )
          }
          if (hash) {
            return (
              <a
                href={`#${hash}`}
                onClick={(e) => {
                  e.preventDefault()
                  onHeadingLink(hash)
                }}
              >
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
  )
})

export function LegalDialog() {
  const { t, i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'en') as Locale
  const dialogRef = useRef<HTMLDialogElement>(null)
  const articleRef = useRef<HTMLElement>(null)
  const tocListRef = useRef<HTMLUListElement>(null)
  const tocBarRef = useRef<HTMLDivElement>(null)
  const pinnedHeading = useRef<string | null>(null)
  const [docId, setDocId] = useState<LegalId | null>(() =>
    typeof window === 'undefined' ? null : hashLegalId(),
  )
  const [loaded, setLoaded] = useState<{
    key: string
    doc: ParsedLegal
  } | null>(null)
  const [failed, setFailed] = useState<{
    key: string
    message: string
  } | null>(null)
  const [activeHeading, setActiveHeading] = useState<string | null>(null)

  const requestKey = docId ? `${locale}:${docId}` : null
  const doc = requestKey && loaded?.key === requestKey ? loaded.doc : null
  const error = requestKey && failed?.key === requestKey ? failed.message : null
  const showLoading = Boolean(requestKey) && !doc && !error
  const showDoc = Boolean(doc)

  useEffect(() => {
    const sync = () => setDocId(hashLegalId())
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (docId) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [docId])

  useEffect(() => {
    if (!docId || !requestKey) return
    let cancelled = false
    void loadLegal(locale, docId)
      .then((parsed) => {
        if (cancelled) return
        setLoaded({ key: requestKey, doc: parsed })
        setFailed(null)
        setActiveHeading(parsed.headings.find((h) => h.depth === 2)?.id ?? null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setFailed({
          key: requestKey,
          message: err instanceof Error ? err.message : 'Failed to load',
        })
      })
    return () => {
      cancelled = true
    }
  }, [docId, locale, requestKey])

  useEffect(() => {
    pinnedHeading.current = null
    const article = articleRef.current
    const scrollRoot =
      dialogRef.current?.querySelector<HTMLElement>('.legal-scroll') ?? null
    if (!article || !scrollRoot || !doc) return
    let frame = 0
    const update = () => {
      frame = 0
      const headings = Array.from(
        article.querySelectorAll<HTMLElement>('h2[id]'),
      )
      if (headings.length === 0) return
      const next =
        pinnedHeading.current ?? currentHeadingId(scrollRoot, headings)
      setActiveHeading((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(update)
    }
    const releasePin = () => {
      pinnedHeading.current = null
    }
    const releasePinFromKey = (event: KeyboardEvent) => {
      const keys = [
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
        ' ',
      ]
      if (!keys.includes(event.key)) return
      const target = event.target
      if (
        event.key === ' ' &&
        target instanceof HTMLElement &&
        target.closest('button, a, input, textarea, select')
      ) {
        return
      }
      releasePin()
    }

    update()
    scrollRoot.addEventListener('scroll', onScroll, { passive: true })
    scrollRoot.addEventListener('wheel', releasePin, { passive: true })
    scrollRoot.addEventListener('touchmove', releasePin, { passive: true })
    scrollRoot.addEventListener('pointerdown', releasePin)
    scrollRoot.addEventListener('keydown', releasePinFromKey)
    const resize = new ResizeObserver(onScroll)
    resize.observe(scrollRoot)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      scrollRoot.removeEventListener('scroll', onScroll)
      scrollRoot.removeEventListener('wheel', releasePin)
      scrollRoot.removeEventListener('touchmove', releasePin)
      scrollRoot.removeEventListener('pointerdown', releasePin)
      scrollRoot.removeEventListener('keydown', releasePinFromKey)
      resize.disconnect()
    }
  }, [doc])

  useEffect(() => {
    const list = tocListRef.current
    const bar = tocBarRef.current
    if (!list || !bar) return

    const sync = () => {
      const overflowing = list.scrollWidth > list.clientWidth + 1
      bar.dataset.overflow = overflowing ? 'true' : 'false'
      bar.dataset.start = list.scrollLeft <= 1 ? 'true' : 'false'
      bar.dataset.end =
        list.scrollLeft + list.clientWidth >= list.scrollWidth - 1
          ? 'true'
          : 'false'
    }

    sync()
    list.addEventListener('scroll', sync, { passive: true })
    const resize = new ResizeObserver(sync)
    resize.observe(list)
    return () => {
      list.removeEventListener('scroll', sync)
      resize.disconnect()
    }
  }, [doc])

  useEffect(() => {
    const list = tocListRef.current
    if (!list || !activeHeading) return
    revealTocChip(list, activeHeading)
  }, [activeHeading, doc])

  const toc: LegalHeading[] = useMemo(
    () => doc?.headings.filter((h) => h.depth === 2) ?? [],
    [doc],
  )

  const onClose = useCallback(() => {
    closeLegalHash()
  }, [])

  const onDialogClose = useCallback(() => {
    if (hashLegalId()) closeLegalHash()
  }, [])

  const onBackdropClick = useCallback(
    (e: ReactMouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose()
    },
    [onClose],
  )

  const switchDoc = useCallback((id: LegalId) => {
    openLegalHash(id, 'replace')
  }, [])

  const scrollToHeading = useCallback((id: string) => {
    const scrollRoot =
      dialogRef.current?.querySelector<HTMLElement>('.legal-scroll')
    const heading = document.getElementById(id)
    if (!scrollRoot || !(heading instanceof HTMLElement)) return
    pinnedHeading.current = id
    setActiveHeading(id)
    scrollHeadingInto(scrollRoot, heading)
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="legal-dialog"
      aria-labelledby="legal-dialog-title"
      onClose={onDialogClose}
      onClick={onBackdropClick}
    >
      {docId ? (
        <div className="legal-sheet" onClick={(e) => e.stopPropagation()}>
          <header className="legal-header">
            <div className="legal-header__main">
              <nav className="legal-tabs" aria-label={t('legal.docsNav')}>
                <button
                  type="button"
                  className={
                    docId === 'terms'
                      ? 'legal-tabs__btn is-active'
                      : 'legal-tabs__btn'
                  }
                  onClick={() => switchDoc('terms')}
                >
                  {t('legal.terms')}
                </button>
                <button
                  type="button"
                  className={
                    docId === 'privacy'
                      ? 'legal-tabs__btn is-active'
                      : 'legal-tabs__btn'
                  }
                  onClick={() => switchDoc('privacy')}
                >
                  {t('legal.privacy')}
                </button>
              </nav>
              <div className="legal-header__actions">
                <LanguageSwitch />
                <button
                  type="button"
                  className="legal-close"
                  onClick={onClose}
                  aria-label={t('legal.close')}
                >
                  <CloseIcon />
                </button>
              </div>
            </div>
          </header>

          <div className="legal-scroll">
            {toc.length > 0 ? (
              <nav className="legal-toc" aria-label={t('legal.contents')}>
                <p className="legal-toc__label">{t('legal.contents')}</p>
                <div className="legal-toc__bar" ref={tocBarRef}>
                  <ul ref={tocListRef}>
                    {toc.map((h) => (
                      <li key={h.id}>
                        <button
                          type="button"
                          className={
                            activeHeading === h.id
                              ? 'legal-toc__btn is-active'
                              : 'legal-toc__btn'
                          }
                          data-heading-id={h.id}
                          aria-current={
                            activeHeading === h.id ? 'location' : undefined
                          }
                          onClick={() => scrollToHeading(h.id)}
                        >
                          {h.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
            ) : null}

            <article ref={articleRef} className="legal-article">
              {showLoading ? (
                <p className="legal-status">{t('legal.loading')}</p>
              ) : null}
              {docId && error ? (
                <p className="legal-status legal-status--error">{error}</p>
              ) : null}
              {showDoc && doc ? (
                <>
                  <h1 id="legal-dialog-title">{doc.title}</h1>
                  <p className="legal-updated">
                    {t('legal.updated')}: {formatUpdated(doc.updated, locale)}
                  </p>
                  <div className="legal-prose">
                    <MarkdownBody
                      doc={doc}
                      onLegalLink={switchDoc}
                      onHeadingLink={scrollToHeading}
                    />
                  </div>
                </>
              ) : null}
            </article>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}

function CloseIcon() {
  return (
    <svg className="legal-close__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6 6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
