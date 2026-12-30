import { readFileSync } from 'node:fs'
import { basename, relative } from 'node:path'
import { codeToHtml, type ThemeRegistration } from 'shiki'
import type { Plugin } from 'vite'

const QUERY = '?gallery'
const PREFIX = '\0gallery:'
const CITE_QUERY = '?cite'
const CITE_PREFIX = '\0cite:'

const galleryTheme: ThemeRegistration = {
  name: 'winzu-gallery',
  type: 'dark',
  colors: {
    'editor.background': '#252321',
    'editor.foreground': '#e8e2d6',
  },
  tokenColors: [
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: '#a39e93' },
    },
    {
      scope: ['keyword', 'storage', 'storage.type', 'storage.modifier'],
      settings: { foreground: '#d4b48a' },
    },
    {
      scope: ['string', 'string.quoted', 'punctuation.definition.string'],
      settings: { foreground: '#c4b496' },
    },
    {
      scope: ['constant', 'constant.numeric', 'constant.language'],
      settings: { foreground: '#d7c4a3' },
    },
    {
      scope: ['entity.name.function', 'support.function'],
      settings: { foreground: '#efe8da' },
    },
    {
      scope: ['variable', 'variable.other', 'meta.object-literal.key'],
      settings: { foreground: '#e8e2d6' },
    },
    {
      scope: ['entity.name.tag', 'entity.other.attribute-name'],
      settings: { foreground: '#d4b48a' },
    },
    {
      scope: ['support.type.property-name', 'meta.property-name'],
      settings: { foreground: '#cfc6b6' },
    },
    {
      scope: ['keyword.other.unit', 'constant.other.color'],
      settings: { foreground: '#d7c4a3' },
    },
    {
      scope: ['punctuation', 'meta.brace'],
      settings: { foreground: '#c8c2b6' },
    },
  ],
}

function dedent(text: string): string {
  const lines = text.split('\n')
  const indents = lines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^ */)?.[0].length ?? 0)
  const min = indents.length > 0 ? Math.min(...indents) : 0
  return lines.map((line) => line.slice(min)).join('\n')
}

function sliceRegion(source: string, css: boolean): string {
  const startMark = css ? '/* #region gallery */' : '// #region gallery'
  const endMark = css ? '/* #endregion gallery */' : '// #endregion gallery'
  const start = source.indexOf(startMark)
  const end = source.indexOf(endMark)
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(`Missing gallery region in source`)
  }
  return dedent(
    source
      .slice(start + startMark.length, end)
      .replace(/^\r?\n/, '')
      .replace(/\r?\n[ \t]*$/, ''),
  )
}

function languageFor(file: string): string {
  if (file.endsWith('.css')) return 'css'
  if (file.endsWith('.ts') || file.endsWith('.tsx')) return 'ts'
  return 'txt'
}

function githubHref(path: string): string {
  return `https://github.com/weisseorchid/winzu-public/blob/main/${path}`
}

function isDeclLine(line: string): boolean {
  return /^(?:\s*)(?:export\s+)?(?:async\s+)?(?:function\s+[A-Za-z_][\w]*\s*\(|(?:const|let)\s+[A-Za-z_][\w]*\s*=)/.test(
    line,
  )
}

function declarationName(line: string): string | null {
  const fn = line.match(
    /^(?:\s*)(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_][\w]*)\s*\(/,
  )
  if (fn) return fn[1]
  const binding = line.match(
    /^(?:\s*)(?:export\s+)?(?:const|let)\s+([A-Za-z_][\w]*)\s*=\s*(?:async\s*)?(?:\(|function\b|[A-Za-z_][\w]*\s*=>)/,
  )
  return binding?.[1] ?? null
}

function findFunctionRange(
  source: string,
  name: string,
): { start: number; end: number } | null {
  const lines = source.split('\n')
  const start = lines.findIndex((line) => declarationName(line) === name)
  if (start < 0) return null

  let brace = 0
  let seenBrace = false
  for (let i = start; i < lines.length; i += 1) {
    for (const ch of lines[i]) {
      if (ch === '{') {
        brace += 1
        seenBrace = true
      } else if (ch === '}') {
        brace -= 1
      }
    }
    if (seenBrace && brace === 0) {
      return { start: start + 1, end: i + 1 }
    }
    if (!seenBrace && i > start) {
      const next = lines[i]
      if (
        next.trim() === '' ||
        next.trim().startsWith('//') ||
        next.trim().startsWith('/*') ||
        isDeclLine(next)
      ) {
        return { start: start + 1, end: i }
      }
    }
  }

  let end = lines.length - 1
  while (end > start && lines[end].trim() === '') end -= 1
  return { start: start + 1, end: end + 1 }
}

function citeMap(source: string, path: string) {
  const names = new Set<string>()
  for (const line of source.split('\n')) {
    const name = declarationName(line)
    if (name) names.add(name)
  }
  const cites: Record<string, { start: number; end: number; href: string }> = {}
  for (const name of names) {
    const range = findFunctionRange(source, name)
    if (!range) continue
    cites[name] = {
      ...range,
      href: `${githubHref(path)}#L${range.start}-L${range.end}`,
    }
  }
  return cites
}

export function studyExcerpts(): Plugin {
  const root = process.cwd()

  return {
    name: 'study-excerpts',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (id.endsWith(CITE_QUERY)) {
        const bare = id.slice(0, -CITE_QUERY.length)
        const resolved = await this.resolve(bare, importer, { skipSelf: true })
        if (!resolved) {
          this.error(`Cannot resolve gallery citations ${id}`)
          return null
        }
        return CITE_PREFIX + resolved.id.split('?')[0] + '.js'
      }
      if (!id.endsWith(QUERY)) return null
      const bare = id.slice(0, -QUERY.length)
      const resolved = await this.resolve(bare, importer, { skipSelf: true })
      if (!resolved) {
        this.error(`Cannot resolve gallery excerpt ${id}`)
        return null
      }
      // Keep a .js suffix so Vite does not treat CSS sources as stylesheets.
      return PREFIX + resolved.id.split('?')[0] + '.js'
    },
    async load(id) {
      if (id.startsWith(CITE_PREFIX)) {
        const file = id.slice(CITE_PREFIX.length).replace(/\.js$/, '')
        this.addWatchFile(file)
        const source = readFileSync(file, 'utf8')
        const path = relative(root, file).split('\\').join('/')
        return `export default ${JSON.stringify(citeMap(source, path))}`
      }
      if (!id.startsWith(PREFIX)) return null
      const file = id.slice(PREFIX.length).replace(/\.js$/, '')
      this.addWatchFile(file)
      const source = readFileSync(file, 'utf8')
      const css = file.endsWith('.css')
      const excerpt = sliceRegion(source, css)
      const html = await codeToHtml(excerpt, {
        lang: languageFor(file),
        theme: galleryTheme,
      })
      const path = relative(root, file).split('\\').join('/')
      const payload = {
        path,
        file: basename(file),
        href: githubHref(path),
        html,
      }
      return `export default ${JSON.stringify(payload)}`
    },
    handleHotUpdate(ctx) {
      const ids = [PREFIX + ctx.file + '.js', CITE_PREFIX + ctx.file + '.js']
      const mods = ids
        .map((id) => ctx.server.moduleGraph.getModuleById(id))
        .filter((mod) => mod != null)
      if (mods.length === 0) return
      for (const mod of mods) ctx.server.moduleGraph.invalidateModule(mod)
      return [...mods, ...ctx.modules]
    },
  }
}

export function isGalleryRequest(id: string): boolean {
  return (
    id.includes(QUERY) ||
    id.includes(CITE_QUERY) ||
    id.startsWith(PREFIX) ||
    id.startsWith(CITE_PREFIX)
  )
}
