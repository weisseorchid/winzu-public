import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { LegalHubPageProps } from '../legal/LegalHubPage'
import type { RouteId } from './route'

type PageModule = { default: ComponentType }
type PageId =
  | 'insights'
  | 'projects'
  | 'legal'
  | 'legalHub'
  | 'insurers'
  | 'studies'
  | 'duals'
  | 'tidal'
  | 'umbra'
  | 'fracture'
  | 'apocalypse'
  | 'notFound'

const loaders: Record<PageId, () => Promise<PageModule>> = {
  insights: () =>
    import('../insights/InsightsPage').then((module) => ({
      default: module.InsightsPage,
    })),
  projects: () =>
    import('../projects/ProjectsPage').then((module) => ({
      default: module.ProjectsPage,
    })),
  legal: () =>
    import('../legal/LegalPage').then((module) => ({
      default: module.LegalPage,
    })),
  legalHub: () =>
    import('../legal/LegalHubPage').then((module) => ({
      default: module.LegalHubPage as ComponentType,
    })),
  insurers: () =>
    import('../data/insurers/InsurersPage').then((module) => ({
      default: module.InsurersPage,
    })),
  studies: () =>
    import('../studies/StudiesPage').then((module) => ({
      default: module.StudiesPage,
    })),
  duals: () =>
    import('../studies/DualsStudyPage').then((module) => ({
      default: module.DualsStudyPage,
    })),
  tidal: () =>
    import('../studies/TidalStudyPage').then((module) => ({
      default: module.TidalStudyPage,
    })),
  umbra: () =>
    import('../studies/UmbraStudyPage').then((module) => ({
      default: module.UmbraStudyPage,
    })),
  fracture: () =>
    import('../studies/FractureStudyPage').then((module) => ({
      default: module.FractureStudyPage,
    })),
  apocalypse: () =>
    import('../studies/ApocalypseStudyPage').then((module) => ({
      default: module.ApocalypseStudyPage,
    })),
  notFound: () =>
    import('../not-found/NotFoundPage').then((module) => ({
      default: module.NotFoundPage,
    })),
}

const pageByRoute = {
  home: null,
  insights: 'insights',
  projects: 'projects',
  legal: 'legalHub',
  privacy: 'legal',
  terms: 'legal',
  insurers: 'insurers',
  studies: 'studies',
  duals: 'duals',
  tidal: 'tidal',
  umbra: 'umbra',
  fracture: 'fracture',
  apocalypse: 'apocalypse',
  'not-found': 'notFound',
} as const satisfies Record<RouteId, PageId | null>

const loaded = new Map<PageId, PageModule>()
const pending = new Map<PageId, Promise<PageModule>>()

function loadPage(id: PageId): Promise<PageModule> {
  const ready = loaded.get(id)
  if (ready) return Promise.resolve(ready)
  const current = pending.get(id)
  if (current) return current
  const promise = loaders[id]().then(
    (module) => {
      loaded.set(id, module)
      pending.delete(id)
      return module
    },
    (error: unknown) => {
      pending.delete(id)
      throw error
    },
  )
  pending.set(id, promise)
  return promise
}

/**
 * React.lazy always suspends on a native promise, even one that is already
 * fulfilled, because `then` runs as a microtask. Hydration would commit the
 * Suspense fallback over the prerendered markup. A thenable that calls its
 * handler immediately renders the loaded page instead.
 */
function fulfilled(module: PageModule): Promise<PageModule> {
  const thenable = {
    then(
      onFulfilled?: ((value: PageModule) => unknown) | null,
    ): Promise<unknown> {
      return Promise.resolve(onFulfilled?.(module))
    },
  }
  return thenable as Promise<PageModule>
}

function lazyPage(id: PageId) {
  return lazy(() => {
    const module = loaded.get(id)
    if (module) return fulfilled(module)
    return loadPage(id)
  })
}

/** Resolve the page module for this route before hydration. Home has none. */
export function preloadRoute(id: RouteId): Promise<void> {
  const page = pageByRoute[id]
  if (!page) return Promise.resolve()
  return loadPage(page).then(() => undefined)
}

export const InsightsPage = lazyPage('insights')
export const ProjectsPage = lazyPage('projects')
export const LegalPage = lazyPage('legal')
export const LegalHubPage = lazyPage('legalHub') as LazyExoticComponent<
  ComponentType<LegalHubPageProps>
>
export const InsurersPage = lazyPage('insurers')
export const StudiesPage = lazyPage('studies')
export const DualsStudyPage = lazyPage('duals')
export const TidalStudyPage = lazyPage('tidal')
export const UmbraStudyPage = lazyPage('umbra')
export const FractureStudyPage = lazyPage('fracture')
export const ApocalypseStudyPage = lazyPage('apocalypse')
export const NotFoundPage = lazyPage('notFound')
