import { useEffect } from 'react'
import { useMessages } from '../i18n/useMessages'
import { GITHUB_ORG } from '../site'
import './AboutPage.css'

export function AboutPage() {
  const { t } = useMessages()

  useEffect(() => {
    if (window.location.hash !== '#contribute') return
    const el = document.getElementById('contribute')
    if (!(el instanceof HTMLElement)) return
    el.scrollIntoView()
    el.focus({ preventScroll: true })
  }, [])

  return (
    <article className="shell about">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {t('about.title')}
        </h1>
        <p className="doc-lede">{t('about.line')}</p>
      </header>

      <section className="about__section" aria-labelledby="about-people">
        <h2 id="about-people" className="about__heading">
          {t('about.peopleTitle')}
        </h2>
        <ul className="people">
          <li className="people__item">
            <span className="people__avatar" aria-hidden="true">
              IM
            </span>
            <div>
              <p className="people__name">{t('about.person.name')}</p>
              <p className="people__role">{t('about.person.role')}</p>
            </div>
          </li>
        </ul>
      </section>

      <section
        id="contribute"
        className="about__section"
        tabIndex={-1}
        aria-labelledby="about-contribute"
      >
        <h2 id="about-contribute" className="about__heading">
          {t('about.contributeTitle')}
        </h2>
        <ul className="contribute">
          <li>
            <h3 className="contribute__title">{t('about.propose.title')}</h3>
            <p className="contribute__body">{t('about.propose.body')}</p>
          </li>
          <li>
            <h3 className="contribute__title">{t('about.github.title')}</h3>
            <p className="contribute__body">
              {t('about.github.before')}{' '}
              <a href={GITHUB_ORG} target="_blank" rel="noopener noreferrer">
                {t('about.github.link')}
              </a>
              {t('about.github.after')}
            </p>
          </li>
          <li>
            <h3 className="contribute__title">{t('about.dataset.title')}</h3>
            <p className="contribute__body">{t('about.dataset.body')}</p>
          </li>
        </ul>
      </section>
    </article>
  )
}
