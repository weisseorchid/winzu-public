import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="study-icon__svg"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function BackIcon() {
  return (
    <Icon>
      <path d="M15 5 8 12l7 7" />
    </Icon>
  )
}

export function SpeakerIcon() {
  return (
    <Icon>
      <path d="M4.5 9.5h3.2L12 6v12l-4.3-3.5H4.5z" />
      <path d="M15.2 9.2a3.6 3.6 0 0 1 0 5.6" />
      <path d="M17.4 7a6.2 6.2 0 0 1 0 10" />
    </Icon>
  )
}

export function SpeakerMutedIcon() {
  return (
    <Icon>
      <path d="M4.5 9.5h3.2L12 6v12l-4.3-3.5H4.5z" />
      <path d="m16 9.5 5 5" />
      <path d="m21 9.5-5 5" />
    </Icon>
  )
}

export function StructuralIcon() {
  return (
    <Icon>
      <path d="M5 7h14" />
      <path d="M5 12h14" />
      <path d="M5 17h14" />
      <path d="M8 5v14" />
      <path d="M16 5v14" />
    </Icon>
  )
}

export function FluidIcon() {
  return (
    <Icon>
      <path d="M4 9c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0 2.2-2.4 2.8-1.6" />
      <path d="M4 15c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0 2.2-2.4 2.8-1.6" />
    </Icon>
  )
}
