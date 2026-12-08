import { useEffect } from 'react'
import { ExternalText } from '../components/ExternalText'
import snapshot from '../content/contributors.json'
import { useMessages } from '../i18n/useMessages'
import {
  CONTRIBUTOR_REPOS,
  githubContributorsUrl,
  githubIssuesUrl,
  githubRepoName,
  githubRepoUrl,
  type RepoKind,
} from '../site'
import { avatarStack, orderedContributors } from './contributors'
import './AboutPage.css'

const KIND_LABEL: Record<
  RepoKind,
  'about.kinds.data' | 'about.kinds.software'
> = {
  data: 'about.kinds.data',
  software: 'about.kinds.software',
}

export function AboutPage() {
  const { t, locale } = useMessages()

  useEffect(() => {
    if (window.location.hash !== '#contribute') return
    const el = document.getElementById('contribute')
    if (!(el instanceof HTMLElement)) return
    el.scrollIntoView()
    el.focus({ preventScroll: true })
  }, [])

  const contribute = [
    {
      title: t('about.propose.title'),
      body: t('about.propose.body'),
      slug: CONTRIBUTOR_REPOS[0].slug,
    },
    {
      title: t('about.dataset.title'),
      body: t('about.dataset.body'),
      slug: CONTRIBUTOR_REPOS[0].slug,
    },
    {
      title: t('about.site.title'),
      body: t('about.site.body'),
      slug: CONTRIBUTOR_REPOS[1].slug,
    },
  ]

  return (
    <article className="shell about">
      <header className="about__band">
        <div className="about__copy">
          <h1 id="page-title" className="doc-title" tabIndex={-1}>
            {t('about.title')}
          </h1>
          <p className="doc-lede">{t('about.line')}</p>
        </div>
      </header>

      <section className="about__band" aria-labelledby="about-projects">
        <h2 id="about-projects" className="about__label">
          {t('about.projectsTitle')}
        </h2>
        <div className="about__body">
          <ul className="projects">
            {CONTRIBUTOR_REPOS.map((repo) => {
              const record = snapshot.repos.find(
                (item) => item.slug === repo.slug,
              )
              const description = (
                repo.description[locale] ??
                record?.description ??
                ''
              ).trim()
              const people = orderedContributors(record?.contributors ?? [])
              const faces = avatarStack(people)
              const name = githubRepoName(repo.slug)
              return (
                <li className="project" key={repo.slug}>
                  <div className="project__text">
                    <p className="project__kind">{t(KIND_LABEL[repo.kind])}</p>
                    <a
                      className="project__name"
                      href={githubRepoUrl(repo.slug)}
                    >
                      <ExternalText note={t('about.external')}>
                        {name}
                      </ExternalText>
                    </a>
                    {description ? (
                      <p className="project__desc">{description}</p>
                    ) : null}
                  </div>
                  <div className="project__side">
                    {faces.shown.length > 0 ? (
                      <ul
                        className="faces"
                        aria-label={t('about.projects.people', { repo: name })}
                      >
                        {faces.shown.map((person) => (
                          <li key={person.login}>
                            <a
                              className="faces__link"
                              href={`https://github.com/${person.login}`}
                              aria-label={t('about.projects.person', {
                                name: person.name,
                              })}
                              title={person.name}
                            >
                              <img
                                src={`/contributors/${person.avatar}`}
                                alt=""
                                width={28}
                                height={28}
                              />
                            </a>
                          </li>
                        ))}
                        {faces.extra > 0 ? (
                          <li className="faces__extra" aria-hidden="true">
                            +{faces.extra}
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                    <a
                      className="project__all"
                      href={githubContributorsUrl(repo.slug)}
                    >
                      <ExternalText note={t('about.external')}>
                        {t('about.projects.contributors')}
                      </ExternalText>
                    </a>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section
        id="contribute"
        className="about__band"
        tabIndex={-1}
        aria-labelledby="about-contribute"
      >
        <h2 id="about-contribute" className="about__label">
          {t('about.contributeTitle')}
        </h2>
        <div className="about__body">
          <ul className="contribute">
            {contribute.map((row) => {
              const record = snapshot.repos.find(
                (item) => item.slug === row.slug,
              )
              const href = record?.issues
                ? githubIssuesUrl(row.slug)
                : githubRepoUrl(row.slug)
              return (
                <li key={row.title}>
                  <a className="contribute__row" href={href}>
                    <span className="contribute__layout">
                      <span className="contribute__title">{row.title}</span>
                      <span className="contribute__body">{row.body}</span>
                      <span className="contribute__dest">
                        <ExternalText note={t('about.external')}>
                          {githubRepoName(row.slug)}
                        </ExternalText>
                      </span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </article>
  )
}
