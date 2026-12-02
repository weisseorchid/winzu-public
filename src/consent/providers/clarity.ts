import type { TrackingProvider } from '../types'

type ClarityApi = typeof import('@microsoft/clarity').default

let started = false
let clarity: ClarityApi | null = null
/** Invalidates an in-flight start so opt-out cannot lose to a late init. */
let startToken = 0

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void
  }
}

function loadClarity(): Promise<ClarityApi> {
  return import('@microsoft/clarity').then((mod) => {
    clarity = mod.default
    return mod.default
  })
}

function start(): void {
  const projectId = import.meta.env.VITE_CLARITY_PROJECT_ID
  if (!projectId) return

  const token = ++startToken

  void loadClarity()
    .then((api) => {
      if (token !== startToken) return

      if (!started) {
        api.init(projectId)
        started = true
      }

      api.consentV2({
        ad_Storage: 'denied',
        analytics_Storage: 'granted',
      })
    })
    .catch(() => {
      // Analytics is optional; a failed chunk must not break the page.
    })
}

function stop(): void {
  startToken += 1
  if (!started || !clarity) return

  clarity.consentV2({
    ad_Storage: 'denied',
    analytics_Storage: 'denied',
  })

  try {
    window.clarity?.('stop')
  } catch {
    // Clarity may not expose stop until the tag finishes loading
  }

  started = false
}

export const clarityProvider: TrackingProvider = {
  id: 'microsoft-clarity',
  category: 'analytics',
  start,
  stop,
}
