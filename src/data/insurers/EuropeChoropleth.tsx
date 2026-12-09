import { useId, useState, type KeyboardEvent } from 'react'
import { EUROPE_MARKERS, EUROPE_PATHS, EUROPE_VIEWBOX } from './geo/europePaths'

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
  const selectionId = useId()
  const [selectedIso, setSelectedIso] = useState<string | null>(null)
  const byIso = new Map(countries.map((row) => [row.iso, row]))
  const max = Math.max(1, ...countries.map((row) => row.value))
  const selected = selectedIso ? byIso.get(selectedIso) : undefined

  const pathIsos = Object.keys(EUROPE_PATHS)
  // Only place markers for valued microstates (empty dots clutter the map).
  const markerIsos = Object.keys(EUROPE_MARKERS).filter(
    (iso) => (byIso.get(iso)?.value ?? 0) > 0,
  )

  const selectCountry = (iso: string, value: number) => {
    if (value <= 0) return
    setSelectedIso((current) => (current === iso ? null : iso))
  }

  const onCountryKeyDown = (
    event: KeyboardEvent<SVGElement>,
    iso: string,
    value: number,
  ) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    selectCountry(iso, value)
  }

  return (
    <div className="chart__canvas europe-map">
      <svg
        className="europe-map__svg"
        viewBox={EUROPE_VIEWBOX}
        role="group"
        aria-labelledby={labelledBy}
        aria-describedby={selected ? selectionId : undefined}
      >
        <g className="europe-map__land">
          {pathIsos.map((iso) => {
            const row = byIso.get(iso)
            const value = row?.value ?? 0
            const label = row?.label ?? iso
            const fill = value > 0 ? scaleFill(value, max) : FILL_EMPTY
            const title =
              value > 0 ? `${label}: ${format(value)}` : `${label}: 0`
            const isSelected = selectedIso === iso
            const className = [
              'europe-map__country',
              value > 0 ? 'europe-map__country--valued' : '',
              isSelected ? 'europe-map__country--selected' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <path
                key={iso}
                className={className}
                d={EUROPE_PATHS[iso]}
                fill={fill}
                stroke={STROKE}
                tabIndex={value > 0 ? 0 : undefined}
                role={value > 0 ? 'button' : undefined}
                aria-pressed={value > 0 ? isSelected : undefined}
                aria-label={value > 0 ? title : undefined}
                onClick={
                  value > 0 ? () => selectCountry(iso, value) : undefined
                }
                onKeyDown={
                  value > 0
                    ? (event) => onCountryKeyDown(event, iso, value)
                    : undefined
                }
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
            const isSelected = selectedIso === iso
            const className = [
              'europe-map__marker',
              value > 0 ? 'europe-map__marker--valued' : '',
              isSelected ? 'europe-map__marker--selected' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <circle
                key={`m-${iso}`}
                className={className}
                cx={marker.x}
                cy={marker.y}
                r={marker.r}
                fill={fill}
                stroke={STROKE}
                tabIndex={value > 0 ? 0 : undefined}
                role={value > 0 ? 'button' : undefined}
                aria-pressed={value > 0 ? isSelected : undefined}
                aria-label={value > 0 ? title : undefined}
                onClick={
                  value > 0 ? () => selectCountry(iso, value) : undefined
                }
                onKeyDown={
                  value > 0
                    ? (event) => onCountryKeyDown(event, iso, value)
                    : undefined
                }
              >
                <title>{title}</title>
              </circle>
            )
          })}
        </g>
      </svg>
      <div className="europe-map__meta">
        <p
          className="europe-map__selection"
          id={selectionId}
          aria-live="polite"
        >
          {selected ? (
            <>
              <span className="europe-map__selection-name">
                {selected.label}
              </span>
              <span className="europe-map__selection-value">
                {format(selected.value)}
              </span>
            </>
          ) : (
            <span className="europe-map__selection-hint">&nbsp;</span>
          )}
        </p>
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
