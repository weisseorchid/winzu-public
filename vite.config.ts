import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * GitHub Pages serves dist/404.html when a path has no file. The copy is the
 * SPA shell; the client route check chooses the view. Asset URLs stay
 * absolute because `base` is `/`.
 */
function githubPagesSpaFallback(): Plugin {
  return {
    name: 'github-pages-spa-fallback',
    apply: 'build',
    writeBundle(options) {
      if (!options.dir) return
      const indexPath = resolve(options.dir, 'index.html')
      copyFileSync(indexPath, resolve(options.dir, '404.html'))
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [react(), githubPagesSpaFallback()],
})
