import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { navEntries } from '../../content/insightState'
import { insights } from '../../content/insights'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import { routePath, type Locale, type RouteId } from '../../routing/route'
import './SiteNav.css'

const NAV_LABEL = {
  insights: 'nav.insights',
  about: 'nav.about',
} as const

export function SiteNav({ route, locale }: { route: RouteId; locale: Locale }) {
  const { t } = useMessages()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const entries = navEntries(insights)

  useEffect(() => {
    if (!open) return
    const root = rootRef.current
    if (!root) return

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || root.contains(event.target)) return
      setOpen(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      setOpen(false)
      buttonRef.current?.focus()
    }

    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget
      if (next instanceof Node && root.contains(next)) return
      if (root.contains(document.activeElement)) return
      setOpen(false)
    }

    const onPopState = () => setOpen(false)

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    root.addEventListener('focusout', onFocusOut)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('focusout', onFocusOut)
      window.removeEventListener('popstate', onPopState)
    }
  }, [open])

  function onNavigate(event: MouseEvent<HTMLAnchorElement>) {
    onInternalLink(event)
    if (event.defaultPrevented) setOpen(false)
  }

  return (
    <nav className="site-nav" aria-label={t('nav.label')} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="site-nav__trigger"
        aria-label={t('nav.menu')}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <HamburgerIcon />
      </button>
      {open ? (
        <div id={menuId} className="site-nav__menu">
          <ul className="site-nav__list">
            {entries.map((id) => (
              <li key={id}>
                <a
                  className="site-nav__link"
                  href={routePath(id, locale)}
                  aria-current={route === id ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  {t(NAV_LABEL[id])}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </nav>
  )
}

function HamburgerIcon() {
  return (
    <svg className="site-nav__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
