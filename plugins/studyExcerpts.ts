import { readFileSync } from 'node:fs'
import { basename, relative } from 'node:path'
import { codeToHtml, type ThemeRegistration } from 'shiki'
import type { Plugin } from 'vite'

const QUERY = '?gallery'
const PREFIX = '\0gallery:'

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

export function studyExcerpts(): Plugin {
  const root = process.cwd()

  return {
    name: 'study-excerpts',
    enforce: 'pre',
    async resolveId(id, importer) {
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
      const galleryId = PREFIX + ctx.file + '.js'
      const mod = ctx.server.moduleGraph.getModuleById(galleryId)
      if (!mod) return
      ctx.server.moduleGraph.invalidateModule(mod)
      return [mod, ...ctx.modules]
    },
  }
}

export function isGalleryRequest(id: string): boolean {
  return id.includes(QUERY) || id.startsWith(PREFIX)
}
