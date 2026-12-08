export type Contributor = {
  login: string
  name: string
  avatar: string
  repos: readonly string[]
  contributions: number
}

/** "a", "a y b", or "a, b y c". The conjunction comes from the locale. */
export function joinRepos(repos: readonly string[], and: string): string {
  if (repos.length === 0) return ''
  if (repos.length === 1) return repos[0] ?? ''
  if (repos.length === 2) return `${repos[0]} ${and} ${repos[1]}`
  const head = repos.slice(0, -1).join(', ')
  return `${head} ${and} ${repos[repos.length - 1]}`
}

export function orderedContributors<T extends Contributor>(
  people: readonly T[],
): T[] {
  return people.slice().sort((a, b) => {
    if (a.contributions !== b.contributions) {
      return b.contributions - a.contributions
    }
    if (a.login < b.login) return -1
    if (a.login > b.login) return 1
    return 0
  })
}

export function assertContributorCopy(): void {
  expect(joinRepos(['only'], 'and'), 'only', 'one repo')
  expect(joinRepos(['a', 'b'], 'y'), 'a y b', 'two repos')
  expect(joinRepos(['a', 'b', 'c'], 'and'), 'a, b and c', 'three repos')
  const ordered = orderedContributors([
    { login: 'b', name: 'B', avatar: 'b.png', repos: ['r'], contributions: 1 },
    { login: 'a', name: 'A', avatar: 'a.jpg', repos: ['r'], contributions: 5 },
    { login: 'c', name: 'C', avatar: 'c.webp', repos: ['r'], contributions: 5 },
  ])
  expect(
    ordered.map((person) => person.login).join(','),
    'a,c,b',
    'contribution order',
  )
}

function expect(actual: string, expected: string, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`)
  }
}
