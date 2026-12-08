export type Contributor = {
  login: string
  name: string
  avatar: string
  contributions: number
}

export type RepoSnapshot = {
  slug: string
  description: string
  issues: boolean
  contributors: readonly Contributor[]
}

export type ContributorSnapshot = {
  repos: readonly RepoSnapshot[]
}

/** Avatars drawn on a project row before the +N overflow. */
export const AVATAR_LIMIT = 4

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

export function avatarStack<T>(people: readonly T[]): {
  shown: T[]
  extra: number
} {
  const shown = people.slice(0, AVATAR_LIMIT)
  return { shown, extra: Math.max(0, people.length - AVATAR_LIMIT) }
}

export function assertContributorCopy(): void {
  const ordered = orderedContributors([
    { login: 'b', name: 'B', avatar: 'b.png', contributions: 1 },
    { login: 'a', name: 'A', avatar: 'a.jpg', contributions: 5 },
    { login: 'c', name: 'C', avatar: 'c.webp', contributions: 5 },
  ])
  expect(
    ordered.map((person) => person.login).join(','),
    'a,c,b',
    'contribution order',
  )
  const stack = avatarStack(ordered)
  expect(String(stack.shown.length), '3', 'short list shows everyone')
  expect(String(stack.extra), '0', 'short list has no overflow')
  const overflow = avatarStack([1, 2, 3, 4, 5, 6, 7])
  expect(String(overflow.shown.length), '4', 'avatar cap')
  expect(String(overflow.extra), '3', 'overflow count')
}

function expect(actual: string, expected: string, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`)
  }
}
