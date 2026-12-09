import { useId } from 'react'
import {
  EUROPE_MARKERS,
  EUROPE_PATHS,
  EUROPE_VIEWBOX,
} from './geo/europePaths'

export type MapCountry = {
  iso: string
  label: string
  value: number
}

/** Sequential scale endpoints matching design tokens (--border → --accent). */
const FILL_EMPTY = '#e8e6e1'
const FILL_LOW = '#f3d5c4'
const FILL_HIGH = '#c23f00'
const STROKE = '#7b776e'

export function EuropeChoropleth({
  countries,
  labelledBy,
  format,
}: {
  countries: MapCountry[]
  labelledBy: string
  format: (value: number) => string
}) {
  const gradientId = `europe-fill-${useId().replace(/:/g, '')}`
  const byIso = new Map(countries.map((row) => [row.iso, row]))
  const max = Math.max(1, ...countries.map((row) => row.value))

  const pathIsos = Object.keys(EUROPE_PATHS)
  // Only place markers for valued microstates (empty dots clutter the map).
  const markerIsos = Object.keys(EUROPE_MARKERS).filter(
    (iso) => (byIso.get(iso)?.value ?? 0) > 0,
  )

  return (
    <div className="chart__canvas europe-map">
      <svg
        className="europe-map__svg"
        viewBox={EUROPE_VIEWBOX}
        role="img"
        aria-labelledby={labelledBy}
      >
        <g className="europe-map__land">
          {pathIsos.map((iso) => {
            const row = byIso.get(iso)
            const value = row?.value ?? 0
            const label = row?.label ?? iso
            const fill = value > 0 ? scaleFill(value, max) : FILL_EMPTY
            const title =
              value > 0 ? `${label}: ${format(value)}` : `${label}: 0`
            return (
              <path
                key={iso}
                className={
                  value > 0
                    ? 'europe-map__country europe-map__country--valued'
                    : 'europe-map__country'
                }
                d={EUROPE_PATHS[iso]}
                fill={fill}
                stroke={STROKE}
                tabIndex={value > 0 ? 0 : undefined}
                role={value > 0 ? 'img' : undefined}
                aria-label={value > 0 ? title : undefined}
              >
                <title>{title}</title>
              </path>
            )
          })}
          {markerIsos.map((iso) => {
            const marker = EUROPE_MARKERS[iso]
            if (!marker) return null
            const row = byIso.get(iso)
            const value = row?.value ?? 0
            const label = row?.label ?? iso
            const fill = value > 0 ? scaleFill(value, max) : FILL_EMPTY
            const title =
              value > 0 ? `${label}: ${format(value)}` : `${label}: 0`
            return (
              <circle
                key={`m-${iso}`}
                className={
                  value > 0
                    ? 'europe-map__marker europe-map__marker--valued'
                    : 'europe-map__marker'
                }
                cx={marker.x}
                cy={marker.y}
                r={marker.r}
                fill={fill}
                stroke={STROKE}
                tabIndex={value > 0 ? 0 : undefined}
                role={value > 0 ? 'img' : undefined}
                aria-label={value > 0 ? title : undefined}
              >
                <title>{title}</title>
              </circle>
            )
          })}
        </g>
      </svg>
      <div className="europe-map__legend" aria-hidden="true">
        <span className="europe-map__legend-label num">{format(1)}</span>
        <svg
          className="europe-map__legend-bar"
          viewBox="0 0 120 8"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor={FILL_LOW} />
              <stop offset="100%" stopColor={FILL_HIGH} />
            </linearGradient>
          </defs>
          <rect
            x="0"
            y="0"
            width="120"
            height="8"
            fill={`url(#${gradientId})`}
            rx="1"
          />
        </svg>
        <span className="europe-map__legend-label num">{format(max)}</span>
      </div>
    </div>
  )
}

function scaleFill(value: number, max: number): string {
  const t = Math.sqrt(Math.min(1, Math.max(0, value / max)))
  return mixHex(FILL_LOW, FILL_HIGH, t)
}

function mixHex(a: string, b: string, t: number): string {
  const ar = parseInt(a.slice(1, 3), 16)
  const ag = parseInt(a.slice(3, 5), 16)
  const ab = parseInt(a.slice(5, 7), 16)
  const br = parseInt(b.slice(1, 3), 16)
  const bg = parseInt(b.slice(3, 5), 16)
  const bb = parseInt(b.slice(5, 7), 16)
  const r = Math.round(ar + (br - ar) * t)
  const g = Math.round(ag + (bg - ag) * t)
  const bl = Math.round(ab + (bb - ab) * t)
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`
}

function toHex(n: number): string {
  return n.toString(16).padStart(2, '0')
}
