import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import type { YearPoint } from './model'
import './charts.css'

export type BarRow = {
  id: string
  label: string
  value: number
  muted?: boolean
}

type Column = {
  header: string
  numeric?: boolean
}

export function ChartFigure({
  titleId,
  title,
  note,
  tableLabel,
  columns,
  rows,
  children,
}: {
  titleId: string
  title: string
  note: string
  tableLabel: string
  columns: Column[]
  rows: string[][]
  children: ReactNode
}) {
  const captionId = useId()
  return (
    <figure className="chart" aria-labelledby={titleId}>
      <figcaption className="chart__caption">
        <h2 className="chart__title" id={titleId}>
          {title}
        </h2>
        <p className="chart__note">{note}</p>
      </figcaption>
      {children}
      <details className="chart__details">
        <summary>{tableLabel}</summary>
        <div className="chart__table-scroll">
          <table className="chart-table">
            <caption id={captionId} className="visually-hidden">
              {title}
            </caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.header}
                    scope="col"
                    className={column.numeric ? 'num' : undefined}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row[0]}-${index}`}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={columns[cellIndex]?.header ?? cellIndex}
                      className={
                        columns[cellIndex]?.numeric ? 'num' : undefined
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

export function HorizontalBarChart({
  rows,
  labelledBy,
  format,
}: {
  rows: BarRow[]
  labelledBy: string
  format: (value: number) => string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useElementWidth(ref)
  const compact = width > 0 && width < 520
  const rowH = compact ? 44 : 32
  const height = Math.max(rowH, rows.length * rowH)

  return (
    <div
      ref={ref}
      className="chart__canvas"
      style={{ minHeight: rows.length * 32 }}
    >
      {width > 0 && rows.length > 0 ? (
        <BarSvg
          rows={rows}
          width={width}
          height={height}
          compact={compact}
          labelledBy={labelledBy}
          format={format}
        />
      ) : null}
    </div>
  )
}

function BarSvg({
  rows,
  width,
  height,
  compact,
  labelledBy,
  format,
}: {
  rows: BarRow[]
  width: number
  height: number
  compact: boolean
  labelledBy: string
  format: (value: number) => string
}) {
  const max = Math.max(...rows.map((row) => row.value), 1)
  const valueW = 56
  const labelW = compact ? width : Math.min(240, Math.round(width * 0.42))
  const barX = compact ? 0 : labelW + 8
  const barMax = Math.max(
    8,
    width - (compact ? valueW + 8 : labelW + 8 + valueW),
  )
  const rowH = compact ? 44 : 32

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-labelledby={labelledBy}
    >
      {rows.map((row, index) => {
        const y = index * rowH
        const barW = Math.max(2, Math.round((row.value / max) * barMax))
        const barY = compact ? y + 22 : y + 10
        const label = compact
          ? fitLabel(row.label, width - 4)
          : fitLabel(row.label, labelW - 4)
        return (
          <g key={row.id}>
            <title>{`${row.label}: ${format(row.value)}`}</title>
            <text
              className="bars__label"
              x={0}
              y={compact ? y + 12 : y + 16}
              dominantBaseline="middle"
            >
              {label}
            </text>
            <rect
              className="bars__track"
              x={barX}
              y={barY}
              width={barMax}
              height={compact ? 10 : 12}
            />
            <rect
              className={row.muted ? 'bars__bar bars__bar--muted' : 'bars__bar'}
              x={barX}
              y={barY}
              width={barW}
              height={compact ? 10 : 12}
            />
            <text
              className="bars__value"
              x={width}
              y={compact ? barY + 5 : y + 16}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {format(row.value)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function TimeSeriesChart({
  points,
  labelledBy,
  format,
  annualLabel,
  cumulativeLabel,
}: {
  points: YearPoint[]
  labelledBy: string
  format: (value: number) => string
  annualLabel: string
  cumulativeLabel: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useElementWidth(ref)

  return (
    <div className="series">
      <div ref={ref} className="chart__canvas" style={{ minHeight: 200 }}>
        {width > 0 && points.length > 0 ? (
          <SeriesSvg
            points={points}
            width={width}
            labelledBy={labelledBy}
            format={format}
          />
        ) : null}
      </div>
      <ul className="chart-legend">
        <li>
          <span className="chart-legend__swatch" aria-hidden="true" />
          {annualLabel}
        </li>
        <li>
          <span
            className="chart-legend__swatch chart-legend__swatch--line"
            aria-hidden="true"
          />
          {cumulativeLabel}
        </li>
      </ul>
    </div>
  )
}

function SeriesSvg({
  points,
  width,
  labelledBy,
  format,
}: {
  points: YearPoint[]
  width: number
  labelledBy: string
  format: (value: number) => string
}) {
  const height = width < 560 ? 200 : 240
  const pad = {
    top: 8,
    right: width < 560 ? 36 : 48,
    bottom: 28,
    left: width < 560 ? 36 : 48,
  }
  const plotW = Math.max(1, width - pad.left - pad.right)
  const plotH = Math.max(1, height - pad.top - pad.bottom)
  const countMax = niceMax(Math.max(...points.map((point) => point.count)))
  const cumulativeMax = niceMax(
    Math.max(...points.map((point) => point.cumulative)),
  )
  const slot = plotW / points.length
  const barW = Math.max(1, slot - 1)
  const yFor = (value: number, max: number) =>
    pad.top + plotH - (value / max) * plotH
  const labelStep = width < 560 ? 20 : 10
  const ticks = [0, 0.5, 1]

  const line = points
    .map((point, index) => {
      const x = pad.left + index * slot + slot / 2
      const y = yFor(point.cumulative, cumulativeMax)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-labelledby={labelledBy}
    >
      {ticks.map((tick) => {
        const y = yFor(tick * countMax, countMax)
        return (
          <g key={tick}>
            <line
              className="series__grid"
              x1={pad.left}
              x2={width - pad.right}
              y1={y}
              y2={y}
            />
            <text
              className="series__tick"
              x={pad.left - 6}
              y={y + 3}
              textAnchor="end"
            >
              {format(Math.round(tick * countMax))}
            </text>
            <text
              className="series__tick"
              x={width - pad.right + 6}
              y={y + 3}
              textAnchor="start"
            >
              {format(Math.round(tick * cumulativeMax))}
            </text>
          </g>
        )
      })}
      {points.map((point, index) => {
        if (point.count <= 0) return null
        const x = pad.left + index * slot + (slot - barW) / 2
        const y = yFor(point.count, countMax)
        const barH = pad.top + plotH - y
        return (
          <rect
            key={point.year}
            className="series__bar"
            x={x}
            y={y}
            width={barW}
            height={barH}
          >
            <title>
              {point.year}: {format(point.count)}
            </title>
          </rect>
        )
      })}
      <polyline className="series__line-halo" points={line} />
      <polyline className="series__line" points={line} />
      {points.map((point, index) => {
        if (point.year % labelStep !== 0) return null
        const x = pad.left + index * slot + slot / 2
        const first = index < points.length * 0.08
        const last = index > points.length * 0.92
        return (
          <text
            key={point.year}
            className="series__year"
            x={x}
            y={height - 8}
            textAnchor={first ? 'start' : last ? 'end' : 'middle'}
          >
            {point.year}
          </text>
        )
      })}
    </svg>
  )
}

function fitLabel(label: string, px: number): string {
  const max = Math.max(4, Math.floor(px / 7))
  if (label.length <= max) return label
  return `${label.slice(0, Math.max(1, max - 1))}…`
}

function niceMax(value: number): number {
  if (value <= 1) return 1
  const exponent = Math.floor(Math.log10(value))
  const magnitude = 10 ** exponent
  const fraction = value / magnitude
  const steps = [1, 1.5, 2, 2.5, 4, 5, 8, 10]
  const step = steps.find((item) => fraction <= item) ?? 10
  return step * magnitude
}

function useElementWidth(ref: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const apply = (next: number) => {
      const rounded = Math.round(next)
      setWidth((current) => (current === rounded ? current : rounded))
    }

    apply(element.clientWidth)
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      apply(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return width
}
