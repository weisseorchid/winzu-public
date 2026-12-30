/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CLARITY_PROJECT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.md?raw' {
  const src: string
  export default src
}

declare module '*?raw' {
  const src: string
  export default src
}

declare module '*?gallery' {
  const excerpt: {
    path: string
    file: string
    href: string
    html: string
  }
  export default excerpt
}

declare module '*?cite' {
  const cites: Record<
    string,
    {
      start: number
      end: number
      href: string
    }
  >
  export default cites
}

/** ISO timestamp from the insurers data package, injected by Vite at build time. */
declare const __WINZU_DATASET_MODIFIED__: string

/** Set only when that package.json declares Apache-2.0. */
declare const __WINZU_DATASET_LICENSE__: string
