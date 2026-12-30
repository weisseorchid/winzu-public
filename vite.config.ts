import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { isGalleryRequest, studyExcerpts } from './plugins/studyExcerpts.ts'

const ASSET_EXT = /\.(avif|png|webp|gif|jpe?g|svg)$/i

/**
 * The SSR bundle must emit the same asset URLs as the client build, or the
 * prerendered `<img>` src would not match hydration. CSS is unused on the server.
 */
function ssrClientAssets(): Plugin {
  const root = process.cwd()
  let manifest: Record<string, { file: string; src?: string }> | null = null

  return {
    name: 'ssr-client-assets',
    apply(_config, env) {
      return env.command === 'build' && env.isSsrBuild === true
    },
    enforce: 'pre',
    buildStart() {
      const manifestPath = resolve(root, 'dist/.vite/manifest.json')
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    },
    load(id) {
      if (isGalleryRequest(id)) return null
      const clean = id.split('?')[0] ?? id
      if (clean.endsWith('.css')) return 'export default {}'
      if (!ASSET_EXT.test(clean)) return null
      const rel = relative(root, clean).split('\\').join('/')
      const entry =
        manifest?.[rel] ??
        Object.values(manifest ?? {}).find((item) => item.src === rel)
      if (!entry) {
        this.error(
          `No client asset for ${rel}. The client build must run before the SSR build.`,
        )
      }
      return `export default ${JSON.stringify(`/${entry.file}`)}`
    },
  }
}

function datasetLicenseUrl(): string {
  try {
    const file = resolve(
      'node_modules/@winzu/insurance-product-data-spain/package.json',
    )
    const data = JSON.parse(readFileSync(file, 'utf8')) as {
      license?: unknown
    }
    return data.license === 'Apache-2.0'
      ? 'https://www.apache.org/licenses/LICENSE-2.0'
      : ''
  } catch {
    return ''
  }
}

function datasetModified(): string {
  try {
    const file = resolve(
      'node_modules/@winzu/insurance-product-data-spain/dist/manifest.json',
    )
    const data = JSON.parse(readFileSync(file, 'utf8')) as {
      generated_at?: unknown
    }
    return typeof data.generated_at === 'string' ? data.generated_at : ''
  } catch {
    return ''
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  base: '/',
  publicDir: isSsrBuild ? false : 'public',
  define: {
    __WINZU_DATASET_MODIFIED__: JSON.stringify(datasetModified()),
    __WINZU_DATASET_LICENSE__: JSON.stringify(datasetLicenseUrl()),
  },
  plugins: [studyExcerpts(), react(), ssrClientAssets()],
  build: {
    manifest: !isSsrBuild,
    rolldownOptions: isSsrBuild
      ? {
          output: {
            // One SSR file so prerender can import lazy routes without a chunk map.
            codeSplitting: false,
          },
        }
      : undefined,
  },
  ssr: {
    // Bundle app dependencies into the prerender file. React stays external so
    // Node loads the node build of react-dom/static, and so there is one copy.
    noExternal: true,
    external: ['react', 'react-dom'],
  },
}))
