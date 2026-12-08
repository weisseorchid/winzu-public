import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { resolve } from 'node:path'

/** Gzip sizes of the landing script and stylesheet linked from dist/index.html. */
export function landingGzip(distDir) {
  const html = readFileSync(resolve(distDir, 'index.html'), 'utf8')
  const js = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1]
  const css = html.match(/href="(\/assets\/index-[^"]+\.css)"/)?.[1]
  if (!js) throw new Error('dist/index.html has no landing script')
  return {
    landingJsGzipBytes: gzipSync(readFileSync(resolve(distDir, js.slice(1))))
      .length,
    landingCssGzipBytes: css
      ? gzipSync(readFileSync(resolve(distDir, css.slice(1)))).length
      : undefined,
    jsPath: js,
  }
}
