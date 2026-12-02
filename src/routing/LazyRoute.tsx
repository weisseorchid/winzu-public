import { Component, Suspense, type ReactNode } from 'react'

type BoundaryProps = {
  children: ReactNode
  fallback: ReactNode
}

type BoundaryState = { failed: boolean }

class ChunkBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

export function LazyRoute({
  children,
  fallback,
  error,
}: {
  children: ReactNode
  fallback: ReactNode
  error: ReactNode
}) {
  return (
    <ChunkBoundary fallback={error}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ChunkBoundary>
  )
}
