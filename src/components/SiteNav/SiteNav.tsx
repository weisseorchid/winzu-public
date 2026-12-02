import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import {
  dataSectionPath,
  routePath,
  type Locale,
  type RouteId,
} from '../../routing/route'
import './SiteNav.css'

export function SiteNav({ route, locale }: { route: RouteId; locale: Locale }) {
  const { t } = useMessages()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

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
      // A press on a link moves focus before click. Leave it mounted so the
      // activation still runs; outside presses are handled above.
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
            <li>
              <a
                className="site-nav__link"
                href={dataSectionPath(locale)}
                onClick={onNavigate}
              >
                {t('nav.data')}
              </a>
              <ul className="site-nav__sub">
                <li>
                  <a
                    className="site-nav__link"
                    href={routePath('insurers', locale)}
                    aria-current={route === 'insurers' ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    {t('insurers.nav')}
                  </a>
                </li>
              </ul>
            </li>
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
