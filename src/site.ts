export const GITHUB_ORG = 'https://github.com/weisseorchid'

/**
 * Repos shown on the about page, in display order.
 * `kind` is the small-caps label key (`about.kinds.*`).
 */
export const CONTRIBUTOR_REPOS = [
  {
    slug: 'weisseorchid/insurance-product-data-spain',
    kind: 'data',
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

export function githubIssuesUrl(repo: string): string {
  return `https://github.com/${repo}/issues/new`
}

export function githubContributorsUrl(repo: string): string {
  return `https://github.com/${repo}/graphs/contributors`
}

export function githubRepoName(repo: string): string {
  const slash = repo.lastIndexOf('/')
  return slash === -1 ? repo : repo.slice(slash + 1)
}
