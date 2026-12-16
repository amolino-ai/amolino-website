import { getHealthCategory, HealthChangeIndicator } from '@/lib/demo-data/app-types.generated'
import { addDays } from '@/lib/demo-data/forecast-derive'
import { formatDate, toDate } from '@/lib/demo-data/format'
import {
  DEFAULT_HEALTH_PERIOD,
  getHealthChartPoints,
  HEALTH_PERIODS,
  HealthPeriod,
  type HealthChartPoint,
} from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import type { HealthHistoryPoint } from '@/lib/demo-data/sample-company'
import { ChevronDoubleDownIcon, ChevronDoubleRightIcon, ChevronDoubleUpIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { APP_LABELS, HEALTH_STEPS } from './labels'

/**
 * The Health drawer's history chart (HealthHistory/HealthHistory.tsx), drawn in SVG and HTML instead of ECharts.
 * Like the app: a line through the period's health scores on a scale from Critical to Healthy, a tooltip with the
 * date and what happened when you point at the line, and a flat line when the period has one point or none.
 */

/** The app's plot is 170px; the help screenshots show it larger, so we match them at article width. */
const CHART_HEIGHT_PX = 200
const PERCENT = 100
/** HealthHistory.tsx: with a single point, the axis runs this many days either side of it. */
const SINGLE_POINT_PADDING_DAYS = 100
/** Axis labels on dates spread evenly across the axis, as many as fit without overlapping. */
const MAX_AXIS_LABELS = 4
const HALF = 0.5
/** Put the tooltip's left or right edge, not its middle, on points this close to the chart's sides. */
const TOOLTIP_EDGE_PERCENT = 20
/** Health levels' upper bounds, top to bottom: each axis label sits just below its line. */
const LEVEL_LINES = [...HEALTH_STEPS].reverse()
const GRID_LINES = [0, 0.25, 0.5, 0.75, 1] as const

const CHANGE_ICONS = {
  [HealthChangeIndicator.Positive]: { icon: ChevronDoubleUpIcon, className: 'text-success-600' },
  [HealthChangeIndicator.Neutral]: { icon: ChevronDoubleRightIcon, className: 'text-neutral-400' },
  [HealthChangeIndicator.Negative]: { icon: ChevronDoubleDownIcon, className: 'text-error-500' },
} as const

interface HealthHistoryChartProps {
  history: HealthHistoryPoint[]
  healthScore: number
  asOf: string
  copy: OpportunityIndicatorsCopy
}

interface Axis {
  start: number
  end: number
  labels: { date: string; percent: number }[]
}

const time = (date: string) => toDate(date).getTime()

function buildAxis(points: HealthChartPoint[], asOf: string): Axis {
  if (points.length === 0) {
    // HealthHistory.tsx: no data draws a flat line at today's health, with no dates on the axis.
    return {
      start: time(addDays(asOf, -SINGLE_POINT_PADDING_DAYS)),
      end: time(addDays(asOf, SINGLE_POINT_PADDING_DAYS)),
      labels: [],
    }
  }
  if (points.length === 1) {
    const date = points[0]!.date
    return {
      start: time(addDays(date, -SINGLE_POINT_PADDING_DAYS)),
      end: time(addDays(date, SINGLE_POINT_PADDING_DAYS)),
      labels: [{ date, percent: HALF * PERCENT }],
    }
  }
  const start = time(points[0]!.date)
  const end = time(points[points.length - 1]!.date)
  const count = Math.min(MAX_AXIS_LABELS, points.length)
  const labels = Array.from({ length: count }, (_, index) => {
    const fraction = (index + HALF) / count
    return { date: new Date(start + (end - start) * fraction).toISOString().slice(0, 10), percent: fraction * PERCENT }
  })
  return { start, end, labels }
}

export function HealthHistoryChart({ history, healthScore, asOf, copy }: HealthHistoryChartProps) {
  const [period, setPeriod] = useState<HealthPeriod>(DEFAULT_HEALTH_PERIOD)
  const [active, setActive] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const lastPointerType = useRef<string | null>(null)

  useEffect(() => {
    const closeOnOutsideTap = (event: globalThis.PointerEvent) => {
      if (plotRef.current && !plotRef.current.contains(event.target as Node)) setActive(null)
    }
    document.addEventListener('pointerdown', closeOnOutsideTap)
    return () => document.removeEventListener('pointerdown', closeOnOutsideTap)
  }, [])

  const points = getHealthChartPoints(history, period, asOf)
  const axis = buildAxis(points, asOf)
  const x = (date: string) => ((time(date) - axis.start) / (axis.end - axis.start)) * PERCENT
  const y = (score: number) => (1 - score) * PERCENT

  // One point or none: the app draws a flat line across the whole chart.
  const linePoints =
    points.length >= 2
      ? points.map((p) => `${x(p.date)},${y(p.health_score)}`)
      : [0, PERCENT].map((px) => `${px},${y(points[0]?.health_score ?? healthScore)}`)

  // Each point owns the strip of chart nearest to it, so pointing anywhere picks the closest date, as in the app.
  const centers = points.map((p) => x(p.date))
  const strips = centers.map((center, index) => ({
    left: index === 0 ? 0 : (centers[index - 1]! + center) * HALF,
    right: index === centers.length - 1 ? PERCENT : (center + centers[index + 1]!) * HALF,
  }))

  const handlePointerEnter = (index: number, event: PointerEvent) => {
    if (event.pointerType === 'mouse') setActive(index)
  }
  const handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setActive(null)
  }
  const handleClick = (index: number) => {
    const isTouch = lastPointerType.current !== null && lastPointerType.current !== 'mouse'
    lastPointerType.current = null
    if (isTouch) setActive(index)
  }

  const selectPeriod = (next: HealthPeriod) => {
    setPeriod(next)
    setActive(null)
  }

  return (
    <div className="@container/chart">
      <div className="flex justify-end pb-2">
        <div className="inline-flex overflow-hidden rounded border border-neutral-200">
          {HEALTH_PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={period === option}
              onClick={() => selectPeriod(option)}
              className={clsx(
                'px-3 py-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500',
                period === option ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:text-neutral-900',
              )}
            >
              <span className="text-xs font-medium">{APP_LABELS.periods[option]}</span>
            </button>
          ))}
        </div>
      </div>

      <HistoryTable points={points} copy={copy} />

      <div className="flex" style={{ height: CHART_HEIGHT_PX }}>
        <div className="relative w-22 shrink-0" aria-hidden="true">
          {LEVEL_LINES.map((level, index) => (
            <span
              key={level}
              className="absolute right-3 mt-1 text-xs font-medium text-neutral-600"
              style={{ top: `${(index / LEVEL_LINES.length) * PERCENT}%` }}
            >
              {level}
            </span>
          ))}
        </div>
        <div ref={plotRef} className="relative flex-1">
          {GRID_LINES.map((line) => (
            <span
              key={line}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-dashed border-neutral-200"
              style={{ top: `${y(line)}%` }}
            />
          ))}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${PERCENT} ${PERCENT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            <polyline
              points={linePoints.join(' ')}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary-600"
            />
          </svg>
          {points.map((point, index) => (
            <button
              key={point.date}
              type="button"
              aria-label={`${formatDate(point.date, 'fullDay')}: ${point.description}`}
              className="absolute inset-y-0 cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
              style={{ left: `${strips[index]!.left}%`, width: `${strips[index]!.right - strips[index]!.left}%` }}
              onPointerDown={(event) => (lastPointerType.current = event.pointerType)}
              onPointerEnter={(event) => handlePointerEnter(index, event)}
              onPointerLeave={handlePointerLeave}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onClick={() => handleClick(index)}
            />
          ))}
          {active !== null && points[active] && (
            <ActivePoint point={points[active]} left={centers[active]!} top={y(points[active].health_score)} />
          )}
        </div>
      </div>
      <div className="relative ml-22 h-6" aria-hidden="true">
        {axis.labels.map((label, index) => (
          <span
            key={label.date}
            className={clsx(
              'absolute top-1.5 -translate-x-1/2 text-xs font-medium whitespace-nowrap text-neutral-600',
              // On a narrow chart, label every other date, as the app does, so labels don't overlap.
              index % 2 === 1 && 'hidden @md/chart:block',
            )}
            style={{ left: `${label.percent}%` }}
          >
            {formatDate(label.date, 'axisDay')}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The highlighted point and its tooltip (HealthHistory.tsx tooltip formatter). */
function ActivePoint({ point, left, top }: { point: HealthChartPoint; left: number; top: number }) {
  const { icon: ChangeIcon, className } = CHANGE_ICONS[point.change]
  const align =
    left < TOOLTIP_EDGE_PERCENT ? 'left-0' : left > PERCENT - TOOLTIP_EDGE_PERCENT ? 'right-0' : '-translate-x-1/2'
  return (
    <>
      <span
        className="pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-white bg-primary-600 shadow-sm"
        style={{ left: `${left}%`, top: `${top}%` }}
      />
      <div
        role="tooltip"
        className={clsx(
          'pointer-events-none absolute z-10 mt-2.5 flex w-max max-w-[280px] gap-2 rounded-md border border-neutral-200 bg-white px-2 py-1 shadow-md',
          align,
        )}
        style={{
          top: `${top}%`,
          left: align === '-translate-x-1/2' ? `${left}%` : undefined,
        }}
      >
        <ChangeIcon className={clsx('size-6 shrink-0', className)} />
        <div>
          <p className="text-xs text-neutral-600">{formatDate(point.date, 'fullDay')}</p>
          <p className="text-sm text-neutral-900">{point.description}</p>
        </div>
      </div>
    </>
  )
}

/** The chart as a table, for screen readers. */
function HistoryTable({ points, copy }: { points: HealthChartPoint[]; copy: OpportunityIndicatorsCopy }) {
  const changeLabels = {
    [HealthChangeIndicator.Positive]: copy.changeUp,
    [HealthChangeIndicator.Negative]: copy.changeDown,
    [HealthChangeIndicator.Neutral]: copy.changeNone,
  }
  return (
    <table className="sr-only">
      <caption>{copy.historyChartLabel}</caption>
      <thead>
        <tr>
          <th scope="col">{copy.historyTableDate}</th>
          <th scope="col">{copy.historyTableHealth}</th>
          <th scope="col">{copy.historyTableChange}</th>
          <th scope="col">{copy.historyTableDescription}</th>
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.date}>
            <td>{formatDate(point.date, 'fullDay')}</td>
            <td>{getHealthCategory(point.health_score)}</td>
            <td>{changeLabels[point.change]}</td>
            <td>{point.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
