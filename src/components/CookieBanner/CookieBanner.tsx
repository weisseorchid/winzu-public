import { useEffect, useId, useRef } from 'react'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import { routePath } from '../../routing/route'
import './CookieBanner.css'

type CookieBannerProps = {
  open: boolean
  /** Move focus to the title only when a person reopens the banner. */
  moveFocus?: boolean
  onAccept: () => void
  onReject: () => void
}

export function CookieBanner({
  open,
  moveFocus = false,
  onAccept,
  onReject,
}: CookieBannerProps) {
  const { t, locale } = useMessages()
  const titleId = useId()
  const bodyId = useId()
  const bannerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (!open) return
    const node = bannerRef.current
    if (!node) return
    const apply = () => {
      document.body.style.paddingBottom = `${node.getBoundingClientRect().height}px`
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(node)
    return () => {
      observer.disconnect()
      document.body.style.paddingBottom = ''
    }
  }, [open])

  useEffect(() => {
    if (!open || !moveFocus) return
    titleRef.current?.focus()
  }, [open, moveFocus])

  if (!open) return null

  return (
    <div
      ref={bannerRef}
      className="cookie-banner"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
    >
      <div className="shell cookie-banner__inner">
        <div className="cookie-banner__copy">
          <p
            ref={titleRef}
            className="cookie-banner__title"
            id={titleId}
            tabIndex={-1}
          >
            {t('cookies.title')}
          </p>
          <p className="cookie-banner__body" id={bodyId}>
            {t('cookies.body')}{' '}
            <a
              className="cookie-banner__privacy"
              href={routePath('privacy', locale)}
              onClick={onInternalLink}
            >
              {t('cookies.privacyLink')}
            </a>
          </p>
        </div>
        <div className="cookie-banner__actions">
          <button
            type="button"
            className="cookie-banner__btn"
            onClick={onReject}
          >
            {t('cookies.reject')}
          </button>
          <button
            type="button"
            className="cookie-banner__btn"
            onClick={onAccept}
          >
            {t('cookies.accept')}
          </button>
        </div>
      </div>
    </div>
  )
}
