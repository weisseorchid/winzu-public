import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { CONTRIBUTOR_DENYLIST, CONTRIBUTOR_REPOS } from '../src/site.ts'

const root = resolve(import.meta.dirname, '..')
const snapshotPath = resolve(root, 'src/content/contributors.json')
const avatarDir = resolve(root, 'public/contributors')
const api = 'https://api.github.com'
const loginPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/

const repoSlugs = CONTRIBUTOR_REPOS.map((repo) => repo.slug)

export function githubHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'winzu-public',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export function avatarDownloadUrl(avatarUrl) {
  const url = new URL(avatarUrl)
  url.searchParams.set('s', '96')
  return url.toString()
}

const AVATAR_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
}

/** Extension for a stored avatar, from the response Content-Type. */
export function avatarExtension(contentType) {
  const mime = String(contentType ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  const ext = AVATAR_EXTENSIONS[mime]
  if (!ext) {
    throw new Error(`unsupported avatar type ${contentType ?? 'unknown'}`)
  }
  return ext
}

export function avatarFilename(login, ext) {
  const filename = `${login}.${ext}`
  if (!/^[A-Za-z0-9-]+\.(png|jpg|webp)$/.test(filename)) {
    throw new Error(`unsafe avatar filename: ${filename}`)
  }
  return filename
}

export function displayName(login, name) {
  if (typeof name !== 'string') return login
  const trimmed = name.trim().replace(/\s+/g, ' ')
  return trimmed || login
}

export function isAutomation(person, denylist) {
  if (!person || typeof person.login !== 'string') return true
  if (person.type === 'Bot') return true
  if (person.login.endsWith('[bot]')) return true
  const denied = new Set(denylist.map((login) => login.toLowerCase()))
  return denied.has(person.login.toLowerCase())
}

/** People kept for one repo, highest contributions first. */
export function visibleContributors(people, denylist) {
  /** @type {Map<string, { login: string, contributions: number }>} */
  const byLogin = new Map()
  for (const person of people) {
    if (isAutomation(person, denylist)) continue
    if (!loginPattern.test(person.login)) {
      throw new Error(`unsafe contributor login: ${person.login}`)
    }
    if (!Number.isFinite(person.contributions)) {
      throw new Error(`missing contributions for ${person.login}`)
    }
    const prev = byLogin.get(person.login)
    byLogin.set(person.login, {
      login: person.login,
      contributions: (prev?.contributions ?? 0) + person.contributions,
    })
  }
  return [...byLogin.values()].sort((a, b) => {
    if (a.contributions !== b.contributions) {
      return b.contributions - a.contributions
    }
    if (a.login < b.login) return -1
    if (a.login > b.login) return 1
    return 0
  })
}

/** Description and issues flag from a GitHub repo payload. */
export function repoDetails(data) {
  const description =
    typeof data?.description === 'string' ? data.description.trim() : ''
  return { description, issues: data?.has_issues === true }
}

function assertContributors() {
  const denylist = ['cursoragent', 'frontend-bot']
  const insurance = visibleContributors(
    [
      { login: 'weisseorchid', contributions: 39, type: 'User' },
      { login: 'cursoragent', contributions: 24, type: 'User' },
      { login: 'dep[bot]', contributions: 3, type: 'Bot' },
      { login: 'renamed[bot]', contributions: 1, type: 'User' },
    ],
    denylist,
  )
  const site = visibleContributors(
    [
      { login: 'ada', contributions: 2, type: 'User' },
      { login: 'weisseorchid', contributions: 40, type: 'User' },
      { login: 'frontend-bot', contributions: 1, type: 'User' },
    ],
    denylist,
  )
  expect(
    insurance.map((person) => person.login).join(','),
    'weisseorchid',
    'bots stay out of a repo',
  )
  expect(
    String(insurance[0].contributions),
    '39',
    'repo contributions are kept',
  )
  expect(
    site.map((person) => person.login).join(','),
    'weisseorchid,ada',
    'each repo is ordered on its own',
  )
  const described = repoDetails({
    description: '  static frontend for winzu  ',
    has_issues: true,
  })
  expect(
    described.description,
    'static frontend for winzu',
    'description is trimmed',
  )
  expect(String(described.issues), 'true', 'issues enabled')
  expect(
    String(repoDetails({ description: null, has_issues: false }).issues),
    'false',
    'issues disabled',
  )
  expect(repoDetails({}).description, '', 'missing description')
  expect(displayName('ada', null), 'ada', 'missing name')
  expect(displayName('ada', '  '), 'ada', 'blank name')
  expect(displayName('ada', 'Ada Lovelace'), 'Ada Lovelace', 'display name')
  const headers = githubHeaders(undefined)
  if ('Authorization' in headers) {
    throw new Error('unauthenticated requests must not send Authorization')
  }
  if (githubHeaders('secret').Authorization !== 'Bearer secret') {
    throw new Error('a token must be sent as a Bearer credential')
  }
  const sized = avatarDownloadUrl(
    'https://avatars.githubusercontent.com/u/1?v=4',
  )
  if (!sized.includes('s=96')) {
    throw new Error(`avatar url is missing s=96: ${sized}`)
  }
  expect(avatarExtension('image/png'), 'png', 'png avatar')
  expect(avatarExtension('image/jpeg'), 'jpg', 'jpeg avatar')
  expect(avatarExtension('image/jpeg; charset=binary'), 'jpg', 'jpeg parameter')
  expect(avatarExtension('image/webp'), 'webp', 'webp avatar')
  expect(avatarFilename('ada', 'jpg'), 'ada.jpg', 'jpeg filename')
  let rejected = false
  try {
    avatarExtension('image/gif')
  } catch {
    rejected = true
  }
  if (!rejected) throw new Error('gif avatars must not be stored')
  if (
    !CONTRIBUTOR_DENYLIST.includes('cursoragent') ||
    !CONTRIBUTOR_DENYLIST.includes('frontend-bot')
  ) {
    throw new Error('the denylist no longer matches the build contract')
  }
}

function expect(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`)
  }
}

async function githubJson(url, token) {
  const response = await fetch(url, { headers: githubHeaders(token) })
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status} for ${url}`)
  }
  return { data: await response.json(), link: response.headers.get('link') }
}

function nextPage(link) {
  if (!link) return null
  for (const part of link.split(',')) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/)
    if (match) return match[1]
  }
  return null
}

async function contributorsFor(repo, token) {
  const people = []
  let url = `${api}/repos/${repo}/contributors?per_page=100`
  for (let page = 0; page < 10 && url; page += 1) {
    const { data, link } = await githubJson(url, token)
    if (!Array.isArray(data)) {
      throw new Error(`contributors for ${repo} were not a list`)
    }
    people.push(...data)
    url = nextPage(link)
  }
  return people
}

async function profileName(login, token) {
  const response = await fetch(`${api}/users/${encodeURIComponent(login)}`, {
    headers: githubHeaders(token),
  })
  if (response.status === 404) return login
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status} for /users/${login}`)
  }
  const data = await response.json()
  return displayName(login, data?.name)
}

async function downloadAvatar(login, avatarUrl) {
  const response = await fetch(avatarDownloadUrl(avatarUrl), {
    headers: {
      Accept: 'image/png,image/jpeg,image/webp,image/*',
      'User-Agent': 'winzu-public',
    },
  })
  if (!response.ok) {
    throw new Error(`avatar download ${response.status}`)
  }
  const ext = avatarExtension(response.headers.get('content-type'))
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length < 8) throw new Error(`empty avatar for ${login}`)
  return { filename: avatarFilename(login, ext), bytes }
}

async function repoPayload(slug, token) {
  const { data } = await githubJson(`${api}/repos/${slug}`, token)
  return repoDetails(data)
}

async function loadFromGitHub(token) {
  const batches = []
  for (const slug of repoSlugs) {
    batches.push({
      slug,
      details: await repoPayload(slug, token),
      people: await contributorsFor(slug, token),
    })
  }

  /** @type {Map<string, string>} */
  const avatarUrls = new Map()
  const visible = batches.map((batch) => {
    const people = visibleContributors(batch.people, CONTRIBUTOR_DENYLIST)
    for (const person of people) {
      const source = batch.people.find((entry) => entry.login === person.login)
      if (!source?.avatar_url) {
        throw new Error(`no avatar for ${person.login}`)
      }
      if (!avatarUrls.has(person.login)) {
        avatarUrls.set(person.login, source.avatar_url)
      }
    }
    return { ...batch, people }
  })

  const avatars = new Map()
  const filenames = new Map()
  const names = new Map()
  for (const [login, url] of avatarUrls) {
    const avatar = await downloadAvatar(login, url)
    avatars.set(avatar.filename, avatar.bytes)
    filenames.set(login, avatar.filename)
    names.set(login, await profileName(login, token))
  }

  const snapshot = {
    repos: visible.map((batch) => ({
      slug: batch.slug,
      description: batch.details.description,
      issues: batch.details.issues,
      contributors: batch.people.map((person) => ({
        login: person.login,
        name: names.get(person.login) ?? person.login,
        avatar: filenames.get(person.login),
        contributions: person.contributions,
      })),
    })),
  }
  return { snapshot, avatars }
}

function emptySnapshot() {
  return {
    repos: repoSlugs.map((slug) => ({
      slug,
      description: '',
      issues: false,
      contributors: [],
    })),
  }
}

function writeSnapshot(snapshot, avatars, options = {}) {
  const writeAvatars = options.avatars !== false
  const json = `${JSON.stringify(snapshot, null, 2)}\n`
  const jsonTemp = `${snapshotPath}.tmp`
  mkdirSync(dirname(snapshotPath), { recursive: true })
  writeFileSync(jsonTemp, json)
  renameSync(jsonTemp, snapshotPath)
  formatSnapshot()
  if (!writeAvatars) return

  mkdirSync(avatarDir, { recursive: true })
  const keep = new Set()
  for (const [filename, bytes] of avatars) {
    const file = resolve(avatarDir, filename)
    const temp = `${file}.tmp`
    writeFileSync(temp, bytes)
    renameSync(temp, file)
    keep.add(filename)
  }
  for (const file of readdirSync(avatarDir)) {
    if (keep.has(file)) continue
    unlinkSync(resolve(avatarDir, file))
  }
}

function snapshotUsable(text) {
  try {
    const data = JSON.parse(text)
    return Boolean(data && Array.isArray(data.repos))
  } catch {
    return false
  }
}

function formatSnapshot() {
  const bin = resolve(root, 'node_modules/prettier/bin/prettier.cjs')
  if (!existsSync(bin)) return
  const result = spawnSync(process.execPath, [bin, '--write', snapshotPath], {
    cwd: root,
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    throw new Error(
      result.stderr?.trim() || 'prettier failed on the contributor snapshot',
    )
  }
}

async function main() {
  const fallback = process.argv.includes('--fallback')
  const token = process.env.GITHUB_TOKEN
  try {
    const { snapshot, avatars } = await loadFromGitHub(token)
    writeSnapshot(snapshot, avatars)
    for (const repo of snapshot.repos) {
      console.log(
        `${repo.slug} issues=${repo.issues} contributors=${repo.contributors.length}`,
      )
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    if (!fallback) {
      console.error(`failed to refresh contributors: ${reason}`)
      process.exitCode = 1
      return
    }
    const current = existsSync(snapshotPath)
      ? readFileSync(snapshotPath, 'utf8')
      : ''
    if (snapshotUsable(current)) {
      console.warn(
        `warning: could not refresh GitHub contributors (${reason}). Building from the snapshot.`,
      )
      return
    }
    writeSnapshot(emptySnapshot(), new Map(), { avatars: false })
    console.warn(
      `warning: could not refresh GitHub contributors (${reason}). Building without avatars.`,
    )
  }
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href

if (isMain) {
  assertContributors()
  await main()
}
