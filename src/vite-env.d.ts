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

/** ISO timestamp from the insurers data package, injected by Vite at build time. */
declare const __WINZU_DATASET_MODIFIED__: string
