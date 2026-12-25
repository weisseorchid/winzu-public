import { useEffect } from 'react'
import { Card } from '../components/Card/Card'
import snapshot from '../content/contributors.json'
import metricsFile from '../content/project-metrics.json'
import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import {
  CONTRIBUTING_URL,
  CONTRIBUTOR_REPOS,
  githubContributorsUrl,
  githubRepoName,
  githubRepoUrl,
} from '../site'
import { avatarStack, orderedContributors } from './contributors'
import { formatDay, projectsCopy } from './copy'
import {
  MetricsColumn,
  type InsuranceMetrics,
  type SoftwareMetrics,
} from './MetricsColumn'
import './ProjectsPage.css'

const metrics = metricsFile as {
  insurance?: InsuranceMetrics
  software?: SoftwareMetrics
}

export function ProjectsPage() {
  const { locale } = useMessages()
  const text = projectsCopy(locale)

  useEffect(() => {
    if (window.location.hash !== '#contribute') return
    const el = document.getElementById('contribute')
    if (!(el instanceof HTMLElement)) return
    el.scrollIntoView()
    el.focus({ preventScroll: true })
  }, [])

  return (
    <article className="shell pj-page">
      <header className="doc-header">
        <h1 id="page-title" className="doc-title" tabIndex={-1}>
          {text.title}
        </h1>
        <p className="doc-lede">{text.dek}</p>
      </header>

      <section
        id="contribute"
        className="pj-colab"
        tabIndex={-1}
        aria-labelledby="contribute-title"
      >
        <h2 id="contribute-title" className="visually-hidden">
          {text.contributeTitle}
        </h2>
        <a className="btn btn--cta" href={CONTRIBUTING_URL}>
          {text.contributeTitle}
          <span className="ext" aria-hidden="true">
            ↗
          </span>
        </a>
      </section>

      <ol className="pj-list">
        {CONTRIBUTOR_REPOS.map((repo) => {
          const name = githubRepoName(repo.slug)
          const titleId = `project-${name}`
          const record = snapshot.repos.find((item) => item.slug === repo.slug)
          const faces = avatarStack(
            orderedContributors(record?.contributors ?? []),
          )
          const asOf =
            repo.kind === 'data'
              ? metrics.insurance?.asOf
              : metrics.software?.asOf
          return (
            <li key={repo.slug}>
              <Card as="article" className="pj" aria-labelledby={titleId}>
                <div className="pj__main">
                  <div className="pj__kicker">
                    <p className="pj__type">{text.kinds[repo.kind]}</p>
                    {asOf ? (
                      <p className="pj-asof">
                        {text.asOf(formatDay(asOf, locale, true))}
                      </p>
                    ) : null}
                  </div>
                  <h2 className="pj__name" id={titleId}>
                    {name}
                  </h2>
                  <p className="pj__line">{repo.description[locale]}</p>
                  <div className="pj__foot">
                    <a
                      className="btn btn--outline pj-more"
                      href={routePath(
                        repo.kind === 'data' ? repo.projectRoute : 'studies',
                        locale,
                      )}
                      onClick={onInternalLink}
                    >
                      {text.seeMore}
                    </a>
                    <div className="pj__meta">
                      <a
                        className="pj-link pj-code"
                        href={githubRepoUrl(repo.slug)}
                      >
                        {text.code}
                        <GitHubIcon />
                      </a>
                      {faces.shown.length > 0 ? (
                        <a
                          className="pj__who"
                          href={githubContributorsUrl(repo.slug)}
                          aria-label={text.contributors(name)}
                        >
                          {faces.shown.map((person) => (
                            <img
                              key={person.login}
                              src={`/contributors/${person.avatar}`}
                              alt=""
                              width={24}
                              height={24}
                            />
                          ))}
                          {faces.extra > 0 ? (
                            <span className="pj__more">+{faces.extra}</span>
                          ) : null}
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
                <MetricsColumn
                  kind={repo.kind}
                  locale={locale}
                  insurance={metrics.insurance}
                  software={metrics.software}
                />
              </Card>
            </li>
          )
        })}
      </ol>
    </article>
  )
}

function GitHubIcon() {
  return (
    <svg
      className="pj-code__icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"
      />
    </svg>
  )
}
