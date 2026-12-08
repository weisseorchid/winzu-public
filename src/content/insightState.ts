export type InsightRef = {
  id: string
  verified: boolean
  asOf: string
  projectRoute: string
}

export type HomeAction =
  | { kind: 'contribute' }
  | { kind: 'project'; projectRoute: string }
  | { kind: 'insights' }

function verifiedOnly<T extends { verified: boolean }>(
  insights: readonly T[],
): T[] {
  return insights.filter((insight) => insight.verified)
}

/** 0 verified: contribute only. 1: that project. 2 or more: the insights index. */
export function homeAction(insights: readonly InsightRef[]): HomeAction {
  const verified = verifiedOnly(insights)
  if (verified.length === 0) return { kind: 'contribute' }
  if (verified.length === 1) {
    return { kind: 'project', projectRoute: verified[0].projectRoute }
  }
  return { kind: 'insights' }
}

/** Insights leads the nav only once two verified insights exist. */
export function navEntries(
  insights: readonly { verified: boolean }[],
): Array<'insights' | 'projects'> {
  if (verifiedOnly(insights).length >= 2) return ['insights', 'projects']
  return ['projects']
}

/** Newest verified insights, capped for the home list. */
export function homeInsights<T extends { verified: boolean; asOf: string }>(
  insights: readonly T[],
  limit = 3,
): T[] {
  return verifiedOnly(insights)
    .slice()
    .sort((a, b) => (a.asOf < b.asOf ? 1 : a.asOf > b.asOf ? -1 : 0))
    .slice(0, limit)
}

export function assertInsightState(): void {
  const older = ref('older', '2026-01-01', 'older-route')
  const middle = ref('middle', '2026-03-01', 'middle-route')
  const summer = ref('summer', '2026-06-01', 'summer-route')
  const newest = ref('newest', '2026-12-01', 'newest-route')
  const hidden = ref('hidden', '2026-12-02', 'hidden-route', false)

  expect(homeAction([]).kind, 'contribute', 'no insights')
  expect(homeAction([hidden]).kind, 'contribute', 'only unverified')
  expect(navEntries([]).join(','), 'projects', 'empty nav')
  expect(String(homeInsights([]).length), '0', 'empty home list')

  const single = homeAction([newest])
  if (single.kind !== 'project' || single.projectRoute !== 'newest-route') {
    throw new Error('one verified insight must link its project')
  }
  expect(navEntries([newest, hidden]).join(','), 'projects', 'one insight nav')
  expect(
    homeInsights([newest, hidden])
      .map((item) => item.id)
      .join(','),
    'newest',
    'one insight on the home',
  )

  expect(homeAction([older, newest]).kind, 'insights', 'two insights')
  expect(
    navEntries([older, summer]).join(','),
    'insights,projects',
    'insights leads the nav',
  )
  expect(
    homeInsights([older, summer, newest, middle, hidden])
      .map((item) => item.id)
      .join(','),
    'newest,summer,middle',
    'home shows the newest three',
  )
}

function ref(
  id: string,
  asOf: string,
  projectRoute: string,
  verified = true,
): InsightRef {
  return { id, verified, asOf, projectRoute }
}

function expect(actual: string, expected: string, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`)
  }
}
