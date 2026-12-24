import { useEffect } from 'react'
import { Card } from '../components/Card/Card'
import snapshot from '../content/contributors.json'
import metricsFile from '../content/project-metrics.json'
import { useMessages } from '../i18n/useMessages'
import { onInternalLink } from '../routing/navigate'
import { routePath } from '../routing/route'
import {
  CONTRIBUTOR_REPOS,
  githubContributorsUrl,
  githubIssuesUrl,
  githubRepoName,
  githubRepoUrl,
} from '../site'
import { avatarStack, orderedContributors } from './contributors'
import { projectsCopy } from './copy'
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

  const [dataRepo, siteRepo] = CONTRIBUTOR_REPOS
  const contribute = [
    {
      label: text.propose,
      href: githubIssuesUrl(dataRepo.slug, text.proposeIssue),
    },
    {
      label: text.dataset,
      href: githubIssuesUrl(dataRepo.slug, text.datasetIssue),
    },
    {
      label: text.site,
      href: githubIssuesUrl(siteRepo.slug, text.siteIssue),
    },
  ]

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
        <h2 id="contribute-title">{text.contributeTitle}</h2>
        <p className="pj-colab__lede">{text.contributeDek}</p>
        <ul>
          {contribute.map((row) => (
            <li key={row.label}>
              <a className="btn btn--outline" href={row.href}>
                {row.label}
                <span className="ext" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <ol className="pj-list">
        {CONTRIBUTOR_REPOS.map((repo) => {
          const name = githubRepoName(repo.slug)
          const titleId = `project-${name}`
          const record = snapshot.repos.find((item) => item.slug === repo.slug)
          const faces = avatarStack(
            orderedContributors(record?.contributors ?? []),
          )
          return (
            <li key={repo.slug}>
              <Card as="article" className="pj" aria-labelledby={titleId}>
                <div className="pj__main">
                  <p className="pj__type">{text.kinds[repo.kind]}</p>
                  <h2 className="pj__name" id={titleId}>
                    {name}
                  </h2>
                  <p className="pj__line">{repo.description[locale]}</p>
                  <div className="pj__foot">
                    <p className="pj__links">
                      {repo.kind === 'data' ? (
                        <a
                          className="pj-link"
                          href={routePath(repo.projectRoute, locale)}
                          onClick={onInternalLink}
                        >
                          {text.seeData}
                          <span className="ext" aria-hidden="true">
                            →
                          </span>
                        </a>
                      ) : null}
                      <a className="pj-link" href={githubRepoUrl(repo.slug)}>
                        {text.code}
                        <span className="ext" aria-hidden="true">
                          ↗
                        </span>
                      </a>
                    </p>
                    {faces.shown.length > 0 ? (
                      <a
                        className="pj__who"
                        href={githubContributorsUrl(repo.slug)}
                        aria-label={text.contributors(name)}
                      >
                        <span className="pj__who-label">
                          {text.contributorsLabel}
                        </span>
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
