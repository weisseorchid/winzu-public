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

const repoNames = CONTRIBUTOR_REPOS.map((repo) => {
  const slash = repo.lastIndexOf('/')
  return slash === -1 ? repo : repo.slice(slash + 1)
})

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

/**
 * @param {Array<{ repo: string, people: Array<{ login?: string, contributions?: number, type?: string }> }>} batches
 * @param {readonly string[]} denylist
 */
export function mergeContributors(batches, denylist) {
  /** @type {Map<string, { login: string, contributions: number, repos: Set<string> }>} */
  const byLogin = new Map()
  for (const batch of batches) {
    const slash = batch.repo.lastIndexOf('/')
    const repoName = slash === -1 ? batch.repo : batch.repo.slice(slash + 1)
    for (const person of batch.people) {
      if (isAutomation(person, denylist)) continue
      if (!loginPattern.test(person.login)) {
        throw new Error(`unsafe contributor login: ${person.login}`)
      }
      if (!Number.isFinite(person.contributions)) {
        throw new Error(`missing contributions for ${person.login}`)
      }
      let row = byLogin.get(person.login)
      if (!row) {
        row = { login: person.login, contributions: 0, repos: new Set() }
        byLogin.set(person.login, row)
      }
      row.contributions += person.contributions
      row.repos.add(repoName)
    }
  }

  return [...byLogin.values()]
    .map((row) => ({
      login: row.login,
      contributions: row.contributions,
      repos: repoNames.filter((name) => row.repos.has(name)),
    }))
    .sort((a, b) => {
      if (a.contributions !== b.contributions) {
        return b.contributions - a.contributions
      }
      if (a.login < b.login) return -1
      if (a.login > b.login) return 1
      return 0
    })
}

function assertContributors() {
  const denylist = ['cursoragent', 'frontend-bot']
  const merged = mergeContributors(
    [
      {
        repo: 'weisseorchid/insurance-product-data-spain',
        people: [
          { login: 'weisseorchid', contributions: 39, type: 'User' },
          { login: 'cursoragent', contributions: 24, type: 'User' },
          { login: 'dep[bot]', contributions: 3, type: 'Bot' },
          { login: 'renamed[bot]', contributions: 1, type: 'User' },
        ],
      },
      {
        repo: 'weisseorchid/winzu-public',
        people: [
          { login: 'weisseorchid', contributions: 40, type: 'User' },
          { login: 'frontend-bot', contributions: 1, type: 'User' },
          { login: 'ada', contributions: 2, type: 'User' },
        ],
      },
    ],
    denylist,
  )
  expect(
    merged.map((person) => person.login).join(','),
    'weisseorchid,ada',
    'excluded accounts stay out and order follows contributions',
  )
  expect(String(merged[0].contributions), '79', 'contributions are summed')
  expect(
    merged[0].repos.join(','),
    'insurance-product-data-spain,winzu-public',
    'repos follow the site list',
  )
  expect(merged[1].repos.join(','), 'winzu-public', 'single repo')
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

async function loadFromGitHub(token) {
  const batches = []
  for (const repo of CONTRIBUTOR_REPOS) {
    batches.push({ repo, people: await contributorsFor(repo, token) })
  }
  const merged = mergeContributors(batches, CONTRIBUTOR_DENYLIST)
  const avatars = new Map()
  const people = []
  for (const person of merged) {
    const source = batches
      .flatMap((batch) => batch.people)
      .find((entry) => entry.login === person.login)
    if (!source?.avatar_url) {
      throw new Error(`no avatar for ${person.login}`)
    }
    const avatar = await downloadAvatar(person.login, source.avatar_url)
    avatars.set(avatar.filename, avatar.bytes)
    people.push({
      login: person.login,
      name: await profileName(person.login, token),
      avatar: avatar.filename,
      repos: person.repos,
      contributions: person.contributions,
    })
  }
  return { people, avatars }
}

function writeSnapshot(people, avatars) {
  mkdirSync(avatarDir, { recursive: true })
  const json = `${JSON.stringify(people, null, 2)}\n`
  const jsonTemp = `${snapshotPath}.tmp`
  mkdirSync(dirname(snapshotPath), { recursive: true })
  writeFileSync(jsonTemp, json)
  renameSync(jsonTemp, snapshotPath)

  const keep = new Set()
  for (const [filename, bytes] of avatars) {
    const file = resolve(avatarDir, filename)
    const temp = `${file}.tmp`
    writeFileSync(temp, bytes)
    renameSync(temp, file)
    keep.add(filename)
  }
  if (!existsSync(avatarDir)) return
  for (const file of readdirSync(avatarDir)) {
    if (keep.has(file)) continue
    unlinkSync(resolve(avatarDir, file))
  }
  formatSnapshot()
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
    const { people, avatars } = await loadFromGitHub(token)
    writeSnapshot(people, avatars)
    console.log(
      `refreshed ${people.length} contributor${people.length === 1 ? '' : 's'}`,
    )
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    if (!fallback || !existsSync(snapshotPath)) {
      console.error(`failed to refresh contributors: ${reason}`)
      process.exitCode = 1
      return
    }
    const snapshot = readFileSync(snapshotPath, 'utf8')
    if (!snapshot.trim().startsWith('[')) {
      console.error('contributor snapshot is not a JSON list')
      process.exitCode = 1
      return
    }
    console.warn(
      `warning: could not refresh GitHub contributors (${reason}). Building from the snapshot.`,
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
