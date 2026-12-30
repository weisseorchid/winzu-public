const REGION_START = '// #region gallery'
const REGION_END = '// #endregion gallery'

function dedent(text: string): string {
  const lines = text.split('\n')
  const indents = lines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^ */)?.[0].length ?? 0)
  const min = indents.length > 0 ? Math.min(...indents) : 0
  return lines.map((line) => line.slice(min)).join('\n')
}

/** Slice a marked region from an engine source imported with Vite `?raw`. */
export function galleryExcerpt(source: string): string {
  const start = source.indexOf(REGION_START)
  const end = source.indexOf(REGION_END)
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Study engine is missing a gallery region')
  }
  return dedent(
    source
      .slice(start + REGION_START.length, end)
      .replace(/^\r?\n/, '')
      .replace(/\r?\n[ \t]*$/, ''),
  )
}

export function studySourceUrl(path: string): string {
  return `https://github.com/weisseorchid/winzu-public/blob/main/${path}`
}
