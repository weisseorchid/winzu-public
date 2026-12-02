import type { MouseEvent } from 'react'

export function navigate(href: string) {
  const next = new URL(href, window.location.origin)
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  const target = `${next.pathname}${next.search}${next.hash}`
  if (current === target) return
  window.history.pushState(null, '', target)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/** Client navigation for same-origin links. Modified clicks keep the browser default. */
export function onInternalLink(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const anchor = event.currentTarget
  if (anchor.target && anchor.target !== '_self') return
  const url = new URL(anchor.href)
  if (url.origin !== window.location.origin) return
  event.preventDefault()
  navigate(`${url.pathname}${url.search}${url.hash}`)
}
