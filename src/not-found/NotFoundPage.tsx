import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import avif480 from './assets/404-480.avif'
import avif960 from './assets/404-960.avif'
import avif1440 from './assets/404-1440.avif'
import png480 from './assets/404-480.png'
import png960 from './assets/404-960.png'
import png1440 from './assets/404-1440.png'
import webp480 from './assets/404-480.webp'
import webp960 from './assets/404-960.webp'
import webp1440 from './assets/404-1440.webp'
import './NotFoundPage.css'

const SIZES = '(min-width: 768px) 720px, calc(100vw - 32px)'

export function NotFoundPage() {
  const { t, locale } = useMessages()

  return (
    <div className="shell not-found">
      <div className="not-found__inner">
        <picture className="not-found__picture">
          <source
            type="image/avif"
            srcSet={`${avif480} 480w, ${avif960} 960w, ${avif1440} 1440w`}
            sizes={SIZES}
          />
          <source
            type="image/webp"
            srcSet={`${webp480} 480w, ${webp960} 960w, ${webp1440} 1440w`}
            sizes={SIZES}
          />
          <img
            src={png960}
            srcSet={`${png480} 480w, ${png960} 960w, ${png1440} 1440w`}
            sizes={SIZES}
            width={1440}
            height={720}
            alt={t('notFound.alt')}
            decoding="async"
          />
        </picture>
        <h1 id="page-title" className="not-found__title" tabIndex={-1}>
          {t('notFound.title')}
        </h1>
        <a
          className="not-found__home"
          href={routePath('home', locale)}
          onClick={onInternalLink}
        >
          {t('notFound.home')}
        </a>
      </div>
    </div>
  )
}
