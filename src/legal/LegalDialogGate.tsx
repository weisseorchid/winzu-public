import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { hashLegalId } from './legalHash'

const LegalDialog = lazy(() =>
  import('./LegalDialog').then((module) => ({
    default: module.LegalDialog,
  })),
)

type BoundaryState = { failed: boolean }

/** A failed legal chunk must not unmount the rest of the page. */
class LegalDialogBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

/**
 * Loads the legal dialog (and its markdown stack) only after a privacy or
 * terms hash is present. Once loaded, the dialog stays mounted so back and
 * forward keep the existing hash handling.
 */
export function LegalDialogGate() {
  const [enabled, setEnabled] = useState(
    () => typeof window !== 'undefined' && hashLegalId() !== null,
  )

  useEffect(() => {
    if (enabled) return

    const sync = () => {
      if (hashLegalId()) setEnabled(true)
    }

    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <LegalDialogBoundary>
      <Suspense fallback={null}>
        <LegalDialog />
      </Suspense>
    </LegalDialogBoundary>
  )
}
