import { OpportunityHealthCategory } from '@/lib/demo-data/app-types.generated'
import { getAxisTicks } from '@/lib/demo-data/chart-axis'
import { formatCurrencyCompact } from '@/lib/demo-data/format'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { HEALTH_STYLES } from '../opportunity-indicators/labels'
import {
  BarFormat,
  ChartKind,
  type BarsChartData,
  type BubblesChartData,
  type HealthChartData,
  type LineChartData,
  type PatternChartData,
  type RadarChartData,
} from './cards'
import { SILENT_DAY_LABELS } from './labels'

/**
 * The charts on the Pipeline page's cards, drawn in HTML and SVG instead of ECharts. Each one is hidden from screen
 * readers, which get the same numbers as a table.
 */

const PERCENT = 100
/** The app's charts are 120px high including the labels along the bottom. */
const PLOT_CLASS = 'relative h-28'
const toPercent = (value: number, max: number) => (max > 0 ? (value / max) * PERCENT : 0)
const AXIS_TEXT = 'text-xs font-medium text-neutral-600'

interface PatternChartProps {
  chart: PatternChartData
  title: string
  copy: PipelinePatternsCopy
}

export function PatternChart({ chart, title, copy }: PatternChartProps) {
  switch (chart.kind) {
    case ChartKind.Bars:
      return <BarsChart chart={chart} title={title} copy={copy} />
    case ChartKind.Health:
      return <HealthChart chart={chart} />
    case ChartKind.Line:
      return <LineChart chart={chart} title={title} copy={copy} />
    case ChartKind.Bubbles:
      return <BubblesChart chart={chart} title={title} copy={copy} />
    case ChartKind.Radar:
      return <RadarChart chart={chart} title={title} copy={copy} />
  }
}

function ChartTable({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) {
  return (
    // Hidden by a wrapper, because a table ignores the 1px width that sr-only gives it and widens the page.
    <div className="sr-only">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The plot with its dashed gridlines and the values up the left side. */
function ValueAxis({
  ticks,
  format,
  children,
}: {
  ticks: number[]
  format: (value: number) => string
  children: ReactNode
}) {
  const max = ticks[ticks.length - 1]!
  return (
    <div className="flex">
      {/* The widest label sets the column's width; the visible ones are placed against the gridlines. */}
      <div className={clsx(PLOT_CLASS, 'shrink-0 pr-2')}>
        <span className={clsx(AXIS_TEXT, 'invisible')}>{format(max)}</span>
        {ticks.map((tick) => (
          <span
            key={tick}
            className={clsx(AXIS_TEXT, 'absolute right-2 translate-y-1/2 leading-none')}
            style={{ bottom: `${toPercent(tick, max)}%` }}
          >
            {format(tick)}
          </span>
        ))}
      </div>
      <div className={clsx(PLOT_CLASS, 'min-w-0 flex-1')}>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute inset-x-0 border-t border-dashed border-neutral-200"
            style={{ bottom: `${toPercent(tick, max)}%` }}
          />
        ))}
        {children}
      </div>
    </div>
  )
}

function BarsChart({ chart, title, copy }: { chart: BarsChartData; title: string; copy: PipelinePatternsCopy }) {
  const isCount = chart.format === BarFormat.Count
  const format = isCount ? String : formatCurrencyCompact
  const ticks = getAxisTicks(Math.max(0, ...chart.bars.map((bar) => bar.value)), isCount)
  const max = ticks[ticks.length - 1]!
  return (
    <>
      <ChartTable
        title={title}
        head={[copy.chartTableGroup, copy.chartTableValue]}
        rows={chart.bars.map((bar) => [bar.label, format(bar.value)])}
      />
      <div aria-hidden="true" className="pt-4">
        <ValueAxis ticks={ticks} format={format}>
          <div className="absolute inset-0 flex items-end">
            {chart.bars.map((bar) => (
              <div key={bar.label} className="flex h-full flex-1 items-end justify-center px-1">
                <div
                  className="w-full max-w-10 rounded-t bg-linear-to-t from-primary-400 to-primary-500"
                  style={{ height: `${toPercent(bar.value, max)}%` }}
                />
              </div>
            ))}
          </div>
        </ValueAxis>
        <div className="flex">
          <span className={clsx(AXIS_TEXT, 'invisible h-0 shrink-0 pr-2')}>{format(max)}</span>
          {chart.bars.map((bar) => (
            <span key={bar.label} className={clsx(AXIS_TEXT, 'mt-2 flex-1 text-center leading-tight')}>
              {bar.label}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

const DONUT_STROKES: Record<OpportunityHealthCategory, string> = {
  [OpportunityHealthCategory.healthy]: 'stroke-success-600',
  [OpportunityHealthCategory.progressing]: 'stroke-primary-600',
  [OpportunityHealthCategory.atRisk]: 'stroke-secondary-500',
  [OpportunityHealthCategory.critical]: 'stroke-error-500',
  [OpportunityHealthCategory.unknown]: 'stroke-neutral-400',
}
/** The ring's middle line and thickness, in a 100-wide drawing: half the radius is the hole, as in the app. */
const DONUT_CENTER = 50
const DONUT_RADIUS = 37.5
const DONUT_THICKNESS = 25

/** The donut with its legend. The legend is a plain list with every number, so it needs no table. */
function HealthChart({ chart }: { chart: HealthChartData }) {
  const total = chart.levels.reduce((sum, level) => sum + level.count, 0)
  const segments = chart.levels.map((level, index) => ({
    ...level,
    length: toPercent(level.count, total),
    start: toPercent(
      chart.levels.slice(0, index).reduce((sum, previous) => sum + previous.count, 0),
      total,
    ),
  }))
  return (
    <div className="flex items-center gap-4 pt-2">
      <svg aria-hidden="true" viewBox="0 0 100 100" className="aspect-square w-28 min-w-0 shrink -rotate-90">
        {segments
          .filter((segment) => segment.count > 0)
          .map((segment) => (
            <circle
              key={segment.category}
              cx={DONUT_CENTER}
              cy={DONUT_CENTER}
              r={DONUT_RADIUS}
              fill="none"
              strokeWidth={DONUT_THICKNESS}
              pathLength={PERCENT}
              strokeDasharray={`${segment.length} ${PERCENT}`}
              strokeDashoffset={-segment.start}
              className={DONUT_STROKES[segment.category]}
            />
          ))}
      </svg>
      <ul className="flex shrink-0 grow flex-col gap-1.5">
        {chart.levels.map(({ category, count }) => {
          const { icon: Icon, text } = HEALTH_STYLES[category]
          return (
            <li key={category} className="flex items-center justify-between gap-2 text-sm">
              <span className={clsx('flex items-center gap-1.5', text)}>
                <Icon aria-hidden="true" className="size-4" />
                {category}
              </span>
              <span className="text-neutral-600">{count}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function LineChart({ chart, title, copy }: { chart: LineChartData; title: string; copy: PipelinePatternsCopy }) {
  const ticks = getAxisTicks(Math.max(0, ...chart.points.map((point) => point.value)), false)
  const max = ticks[ticks.length - 1]!
  const lastDay = Math.max(1, ...chart.points.map((point) => point.day))
  const line = [{ day: 0, value: chart.points[0]?.value ?? 0 }, ...chart.points]
    .map((point) => `${toPercent(point.day, lastDay)},${PERCENT - toPercent(point.value, max)}`)
    .join(' ')
  return (
    <>
      <ChartTable
        title={title}
        head={[copy.chartTableGroup, copy.chartTableValue]}
        rows={chart.points
          .filter((point) => point.value > 0)
          .map((point) => [String(point.day), formatCurrencyCompact(point.value)])}
      />
      <div aria-hidden="true" className="@container pt-4">
        <ValueAxis ticks={ticks} format={formatCurrencyCompact}>
          <svg
            viewBox={`0 0 ${PERCENT} ${PERCENT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <polyline
              points={line}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary-400"
            />
          </svg>
        </ValueAxis>
        <div className="flex">
          <span className={clsx(AXIS_TEXT, 'invisible h-0 shrink-0 pr-2')}>{formatCurrencyCompact(max)}</span>
          <div className="relative mt-2 h-8 flex-1 @xs:h-4">
            {Object.entries(SILENT_DAY_LABELS).map(([day, label]) => (
              <span
                key={day}
                className={clsx(
                  AXIS_TEXT,
                  'absolute w-min text-center @xs:whitespace-nowrap',
                  Number(day) === lastDay ? '-translate-x-full' : '-translate-x-1/2',
                )}
                style={{ left: `${toPercent(Number(day), lastDay)}%` }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function BubblesChart({ chart, title, copy }: { chart: BubblesChartData; title: string; copy: PipelinePatternsCopy }) {
  const columnsStyle = { gridTemplateColumns: `2rem repeat(${chart.columns.length}, minmax(0, 1fr))` }
  // Most pushes at the top, as in the app.
  const rows = [...chart.rows].reverse()
  return (
    <>
      <ChartTable
        title={title}
        head={[copy.chartTablePushes, ...chart.columns]}
        rows={rows.map((row) => [row.label, ...row.counts.map(String)])}
      />
      <div aria-hidden="true" className="pt-4">
        {rows.map((row) => (
          <div key={row.label} className="grid" style={columnsStyle}>
            <span className={clsx(AXIS_TEXT, 'self-center')}>{row.label}</span>
            {row.counts.map((count, index) => (
              <span
                key={chart.columns[index]}
                className="flex h-9 items-center justify-center border-t border-l border-neutral-200 bg-neutral-50"
              >
                {count > 0 && (
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary-700 text-xs font-medium text-white">
                    {count}
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
        <div className="grid" style={columnsStyle}>
          <span />
          {chart.columns.map((column) => (
            <span key={column} className={clsx(AXIS_TEXT, 'mt-2 text-center leading-tight')}>
              {column}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

/** The radar's drawing, in its own units: wide enough for the field names on either side. */
const RADAR = { width: 280, height: 180, centerX: 140, centerY: 90, radius: 62, labelGap: 10, rings: 4 } as const
/** A field this close to straight up or down gets its name centred on it, on one line. */
const RADAR_CENTERED = 0.1
const RADAR_LINE_HEIGHT = 13

function RadarChart({ chart, title, copy }: { chart: RadarChartData; title: string; copy: PipelinePatternsCopy }) {
  // The first field points straight up, and the rest go clockwise.
  const at = (index: number, distance: number) => {
    const angle = (index / chart.fields.length) * 2 * Math.PI
    // Rounded so the server and the browser draw the same text.
    return {
      x: Number((RADAR.centerX + Math.sin(angle) * distance).toFixed(1)),
      y: Number((RADAR.centerY - Math.cos(angle) * distance).toFixed(1)),
      side: Math.sin(angle),
    }
  }
  const outline = (distanceOf: (index: number) => number) =>
    chart.fields.map((_, index) => `${at(index, distanceOf(index)).x},${at(index, distanceOf(index)).y}`).join(' ')

  return (
    <>
      <ChartTable
        title={title}
        head={[copy.chartTableGroup, copy.chartTableValue]}
        rows={chart.fields.map((field) => [field.label, `${Math.round(field.percent)}%`])}
      />
      <svg aria-hidden="true" viewBox={`0 0 ${RADAR.width} ${RADAR.height}`} className="mx-auto w-full max-w-72">
        {Array.from({ length: RADAR.rings }, (_, ring) => (
          <polygon
            key={ring}
            points={outline(() => (RADAR.radius * (ring + 1)) / RADAR.rings)}
            fill="none"
            className="stroke-neutral-200"
          />
        ))}
        {chart.fields.map((field, index) => {
          const end = at(index, RADAR.radius)
          const label = at(index, RADAR.radius + RADAR.labelGap)
          const isCentered = Math.abs(label.side) < RADAR_CENTERED
          // Names at the sides go one word per line, so the chart stays readable on a phone.
          const lines = isCentered ? [field.label] : field.label.split(' ')
          return (
            <g key={field.label}>
              <line
                x1={RADAR.centerX}
                y1={RADAR.centerY}
                x2={end.x}
                y2={end.y}
                strokeDasharray="3 3"
                className="stroke-neutral-200"
              />
              <text
                y={label.y - ((lines.length - 1) * RADAR_LINE_HEIGHT) / 2}
                dominantBaseline="middle"
                textAnchor={isCentered ? 'middle' : label.side > 0 ? 'start' : 'end'}
                className="fill-neutral-600 text-xs"
              >
                {lines.map((line, lineIndex) => (
                  <tspan key={line} x={label.x} dy={lineIndex === 0 ? 0 : RADAR_LINE_HEIGHT}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          )
        })}
        <polygon
          points={outline((index) => (RADAR.radius * chart.fields[index]!.percent) / PERCENT)}
          strokeWidth={2}
          strokeLinejoin="round"
          className="fill-primary-400/40 stroke-primary-500"
        />
      </svg>
    </>
  )
}
