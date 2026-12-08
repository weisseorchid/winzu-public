import { useId } from 'react'
import { useMessages } from '../../i18n/useMessages'
import { onInternalLink } from '../../routing/navigate'
import { routePath } from '../../routing/route'
import './CookieBanner.css'

type CookieBannerProps = {
  open: boolean
  onAccept: () => void
  onReject: () => void
}

export function CookieBanner({ open, onAccept, onReject }: CookieBannerProps) {
  const { t, locale } = useMessages()
  const titleId = useId()
  const bodyId = useId()

  if (!open) return null

  return (
    <div
      className="cookie-banner"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
    >
      <div className="shell cookie-banner__inner">
        <div className="cookie-banner__copy">
          <p className="cookie-banner__title" id={titleId}>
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
