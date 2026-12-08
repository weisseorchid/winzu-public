export const GITHUB_ORG = 'https://github.com/weisseorchid'

/** Repos whose contributors are shown on the about page. Owner and name. */
export const CONTRIBUTOR_REPOS = [
  'weisseorchid/insurance-product-data-spain',
  'weisseorchid/winzu-public',
] as const

/**
 * Logins left out even when GitHub does not mark the account as a bot.
 * Compared case-insensitively.
 */
export const CONTRIBUTOR_DENYLIST = ['cursoragent', 'frontend-bot'] as const

export const INSURANCE_CODE_REPO = githubRepoUrl(CONTRIBUTOR_REPOS[0])

export function githubRepoUrl(repo: string): string {
  return `https://github.com/${repo}`
}

export function githubContributorsUrl(repo: string): string {
  return `https://github.com/${repo}/graphs/contributors`
}

export function githubRepoName(repo: string): string {
  const slash = repo.lastIndexOf('/')
  return slash === -1 ? repo : repo.slice(slash + 1)
}
