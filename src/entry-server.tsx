import { prerender } from 'react-dom/static'
import { StrictMode } from 'react'
import App from './App'
import { initI18n } from './i18n'
import { assertHeadCopy } from './routes/manifest'
import { RouteProvider } from './routing/RouteProvider'
import { readLocation, type RouteState } from './routing/route'
import { describeHead, headTagsHtml } from './seo/head'

export {
  canonicalPathname,
  localeFromPathname,
  readLocation,
  resolveRoute,
} from './routing/route'
export { assertHeadCopy, routes } from './routes/manifest'
export {
  publishTargets,
  redirectDocument,
  robotsTxt,
  sitemapXml,
} from './seo/publish'
export { describeHead }
export { assertInsightFigures } from './content/verifyInsights'
export { assertContributorCopy } from './projects/contributors'

export type RenderedPage = {
  appHtml: string
  headHtml: string
  lang: RouteState['locale']
  route: RouteState['id']
  boot: {
    route: RouteState['id']
    locale: RouteState['locale']
    pathname: string
  }
}

export async function render(pathname: string): Promise<RenderedPage> {
  assertHeadCopy()
  const location = readLocation(pathname)
  await initI18n(location.locale)

  const errors: unknown[] = []
  const { prelude, postponed } = await prerender(
    <StrictMode>
      <RouteProvider initial={location}>
        <App />
      </RouteProvider>
    </StrictMode>,
    {
      // Keep completed study pages inline. The default 12800-byte chunk
      // splits highlighted excerpts into a hidden swap segment.
      progressiveChunkSize: 512000,
      onError(error) {
        errors.push(error)
        console.error(error)
      },
      onBrowserBailout(error) {
        errors.push(error)
      },
    },
  )

  const appHtml = await new Response(prelude).text()
  if (postponed) {
    throw new Error(`Prerender postponed ${pathname}`)
  }
  if (errors.length > 0) {
    throw new Error(`Prerender failed for ${pathname}`)
  }
  if (!appHtml.includes('class="app"')) {
    throw new Error(`Prerender produced an empty shell for ${pathname}`)
  }

  const head = describeHead(location.id, location.locale)
  return {
    appHtml,
    headHtml: headTagsHtml(head),
    lang: location.locale,
    route: location.id,
    boot: {
      route: location.id,
      locale: location.locale,
      pathname: location.pathname,
    },
  }
}
