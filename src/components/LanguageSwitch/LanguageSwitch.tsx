import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { locales } from '../../i18n'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import { switchLocalePath } from '../../routing/route'
import { usePathname } from '../../routing/useRoute'
import './LanguageSwitch.css'

export function LanguageSwitch() {
  const { t, locale: active } = useMessages()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const root = rootRef.current
    if (!root) return

    root.querySelector<HTMLAnchorElement>('[aria-current="true"]')?.focus()

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return
      if (!root.contains(event.target)) setOpen(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
        return
      }

      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

      const items = [...root.querySelectorAll<HTMLAnchorElement>('.lang__item')]
      const index = items.indexOf(document.activeElement as HTMLAnchorElement)
      if (index === -1) return

      event.preventDefault()
      const next =
        event.key === 'ArrowDown'
          ? items[(index + 1) % items.length]
          : items[(index - 1 + items.length) % items.length]
      next?.focus()
    }

    const onFocusOut = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node)) {
        setOpen(false)
        return
      }
      if (!root.contains(event.relatedTarget)) setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    root.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('focusout', onFocusOut)
    }
  }, [open])

  function onSelect(event: MouseEvent<HTMLAnchorElement>) {
    onInternalLink(event)
    if (!event.defaultPrevented) return
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <div className="lang" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="lang__trigger"
        aria-label={t('language.label')}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <GlobeIcon />
      </button>
      {open ? (
        <div id={menuId} className="lang__menu">
          <ul className="lang__list" aria-label={t('language.label')}>
            {locales.map((locale) => {
              const selected = active === locale.code
              return (
                <li key={locale.code}>
                  <a
                    className="lang__item"
                    href={withLocationSuffix(
                      switchLocalePath(pathname, locale.code),
                    )}
                    hrefLang={locale.code}
                    lang={locale.code}
                    aria-current={selected ? 'true' : undefined}
                    onClick={(event) => onSelect(event)}
                  >
                    {t(locale.nameKey)}
                    <span className="lang__mark" aria-hidden="true">
                      {selected ? <CheckIcon /> : null}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function withLocationSuffix(pathname: string): string {
  if (typeof window === 'undefined') return pathname
  return `${pathname}${window.location.search}${window.location.hash}`
}

function GlobeIcon() {
  return (
    <svg className="lang__icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="4"
        ry="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3 12h18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="lang__check" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
