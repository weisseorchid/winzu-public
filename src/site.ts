/** Repos on the projects page, in display order. */
export const CONTRIBUTOR_REPOS = [
  {
    slug: 'weisseorchid/insurance-product-data-spain',
    kind: 'data',
    projectRoute: 'insurers',
    description: {
      es: 'Datos públicos sobre el mercado de seguros en España.',
      en: 'Public data on the insurance market in Spain.',
    },
  },
  {
    slug: 'weisseorchid/winzu-public',
    kind: 'software',
    description: {
      es: 'El código de esta web.',
      en: 'The code behind this site.',
    },
  },
] as const

export type ContributorRepo = (typeof CONTRIBUTOR_REPOS)[number]
export type RepoKind = ContributorRepo['kind']

/**
 * Logins left out even when GitHub does not mark the account as a bot.
 * Compared case-insensitively.
 */
export const CONTRIBUTOR_DENYLIST = ['cursoragent', 'frontend-bot'] as const

export const INSURANCE_CODE_REPO = githubRepoUrl(CONTRIBUTOR_REPOS[0].slug)

export function githubRepoUrl(repo: string): string {
  return `https://github.com/${repo}`
}

export function githubIssuesUrl(
  repo: string,
  issue?: { title?: string; body?: string },
): string {
  const url = new URL(`https://github.com/${repo}/issues/new`)
  if (issue?.title) url.searchParams.set('title', issue.title)
  if (issue?.body) url.searchParams.set('body', issue.body)
  return url.toString()
}

export function githubContributorsUrl(repo: string): string {
  return `https://github.com/${repo}/graphs/contributors`
}

export function githubRepoName(repo: string): string {
  const slash = repo.lastIndexOf('/')
  return slash === -1 ? repo : repo.slice(slash + 1)
}
