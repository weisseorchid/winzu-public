import { useEffect } from 'react'
import contributors from '../content/contributors.json'
import { useMessages } from '../i18n/useMessages'
import {
  CONTRIBUTOR_REPOS,
  INSURANCE_CODE_REPO,
  githubContributorsUrl,
  githubRepoName,
} from '../site'
import { joinRepos, orderedContributors } from './contributors'
import './AboutPage.css'

export function AboutPage() {
  const { t } = useMessages()
  const people = orderedContributors(contributors)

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
          {people.map((person) => (
            <li className="people__item" key={person.login}>
              <img
                className="people__avatar"
                src={`/contributors/${person.login}.png`}
                alt=""
                width={44}
                height={44}
              />
              <div>
                <p className="people__name">
                  <a
                    href={`https://github.com/${person.login}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {person.name}
                    <span aria-hidden="true"> ↗</span>
                  </a>
                </p>
                <p className="people__role">
                  {t('about.contributors.role', {
                    repos: joinRepos(person.repos, t('about.contributors.and')),
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="people__more">
          {t('about.contributors.more')}
          {CONTRIBUTOR_REPOS.map((repo, index) => {
            const last = index === CONTRIBUTOR_REPOS.length - 1
            const separator =
              index === 0
                ? ' '
                : last
                  ? ` ${t('about.contributors.and')} `
                  : ', '
            return (
              <span key={repo}>
                {separator}
                <a
                  href={githubContributorsUrl(repo)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {githubRepoName(repo)}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </span>
            )
          })}
          {t('about.contributors.moreAfter')}
        </p>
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
              <a
                href={INSURANCE_CODE_REPO}
                target="_blank"
                rel="noopener noreferrer"
              >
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
