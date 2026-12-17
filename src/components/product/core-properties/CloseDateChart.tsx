'use client'

import {
  CloseDateDirection,
  getCloseDateChartDomain,
  type CloseDateChange,
  type CloseDateRevision,
} from '@/lib/demo-data/core-properties'
import type { CorePropertiesCopy } from '@/lib/demo-data/core-properties-copy'
import { formatDate, toDate } from '@/lib/demo-data/format'
import { clsx } from 'clsx'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { CORE_PROPERTIES_LABELS as LABELS, formatDaysBadge } from './labels'

/**
 * The Close date history chart (CloseDateTrendChart.tsx), drawn in SVG and HTML instead of recharts. Across: when
 * each change was made. Up: the close date it set. Like the app:
 * - the close date as steps, each change a dot: grey for the first date, red when pushed out, green when pulled in;
 * - the Timeline, a diagonal where the close date equals the day it was set: a date on or under it is in the past;
 * - an optional trend line straight through the changes;
 * - a tooltip with the change, its date and the new close date.
 */

/** The app's chart is 264px including its axes. */
const PLOT_HEIGHT_PX = 220
const PERCENT = 100
/** Keep dots off the plot's edges. */
const EDGE_PADDING_PERCENT = 6
const AXIS_LABELS = 4
const HALF = 0.5
/** Put the tooltip's left or right edge, not its middle, on dots this close to the chart's sides. */
const TOOLTIP_EDGE_PERCENT = 25
/** Below this height, the tooltip opens under the dot instead of over it. */
const TOOLTIP_FLIP_PERCENT = 35

export const DIRECTION_STYLES = {
  [CloseDateDirection.Initial]: { dot: 'bg-neutral-300', badge: 'bg-neutral-100 text-neutral-700' },
  [CloseDateDirection.PushedOut]: { dot: 'bg-error-600', badge: 'bg-error-50 text-error-700' },
  [CloseDateDirection.PulledIn]: { dot: 'bg-success-500', badge: 'bg-success-50 text-success-700' },
} as const

interface CloseDateChartProps {
  revisions: CloseDateRevision[]
  createdDate: string
  asOf: string
  showTrendLine: boolean
  copy: CorePropertiesCopy
}

const time = (date: string) => toDate(date).getTime()

/** Maps a date in [start, end] to a percent along the plot, inside its padding. */
function scale(start: string, end: string): (date: string) => number {
  const from = time(start)
  const span = Math.max(time(end) - from, 1)
  return (date: string) => EDGE_PADDING_PERCENT + ((time(date) - from) / span) * (PERCENT - EDGE_PADDING_PERCENT * 2)
}

/** Dates spread evenly across a range, for axis labels. */
function axisDates(start: string, end: string): string[] {
  const from = time(start)
  const span = time(end) - from
  return Array.from({ length: AXIS_LABELS }, (_, index) =>
    new Date(from + span * ((index + HALF) / AXIS_LABELS)).toISOString().slice(0, 10),
  )
}

export function CloseDateChart({ revisions, createdDate, asOf, showTrendLine, copy }: CloseDateChartProps) {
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

  const history: CloseDateChange[] = revisions
  const domain = getCloseDateChartDomain(history, createdDate, asOf)
  const x = scale(...domain.updated)
  // Later close dates sit higher.
  const yUp = scale(...domain.closeDate)
  const y = (date: string) => PERCENT - yUp(date)

  // Each close date holds until the next change, and the current one until today.
  const steps = revisions.flatMap((revision, index) => {
    const until = revisions[index + 1]?.changedAt ?? asOf
    return [`${x(revision.changedAt)},${y(revision.closeDate)}`, `${x(until)},${y(revision.closeDate)}`]
  })
  const trend = revisions.map((r) => `${x(r.changedAt)},${y(r.closeDate)}`)
  const timelineStart = createdDate
  const timeline = [`${x(timelineStart)},${y(timelineStart)}`, `${x(asOf)},${y(asOf)}`]
  const bottom = PERCENT

  const handleClick = (index: number) => {
    const isTouch = lastPointerType.current !== null && lastPointerType.current !== 'mouse'
    lastPointerType.current = null
    if (isTouch) setActive((current) => (current === index ? null : index))
  }

  return (
    <div className="@container/chart">
      <ChartTable revisions={revisions} copy={copy} />
      <div className="flex">
        <span
          aria-hidden="true"
          className="w-4 shrink-0 rotate-180 self-center text-xs font-medium whitespace-nowrap text-neutral-600 [writing-mode:vertical-rl]"
        >
          {LABELS.axisCloseDate}
        </span>
        <div aria-hidden="true" className="relative w-14 shrink-0" style={{ height: PLOT_HEIGHT_PX }}>
          {axisDates(...domain.closeDate).map((date) => (
            <span
              key={date}
              className="absolute right-2 -translate-y-1/2 text-xs font-medium whitespace-nowrap text-neutral-600"
              style={{ top: `${y(date)}%` }}
            >
              {formatDate(date, 'shortMonthDay')}
            </span>
          ))}
        </div>
        <div
          ref={plotRef}
          className="relative min-w-0 flex-1 border-b border-l border-neutral-200"
          style={{ height: PLOT_HEIGHT_PX }}
        >
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${PERCENT} ${PERCENT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            {/* Under the Timeline: dates already past when they were set. */}
            <polygon
              points={[...timeline, `${x(asOf)},${bottom}`, `${x(timelineStart)},${bottom}`].join(' ')}
              className="fill-primary-50"
            />
            <polyline
              points={timeline.join(' ')}
              fill="none"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              className="stroke-primary-500"
            />
            <polyline
              points={steps.join(' ')}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-neutral-300"
            />
            {showTrendLine && (
              <polyline
                data-trend-line
                points={trend.join(' ')}
                fill="none"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
                className="stroke-neutral-600"
              />
            )}
          </svg>
          <span
            aria-hidden="true"
            className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-white bg-primary-500"
            style={{ left: `${x(asOf)}%`, top: `${y(asOf)}%` }}
          />
          {revisions.map((revision, index) => (
            <button
              key={revision.changedAt}
              type="button"
              aria-label={`${LABELS.directions[revision.direction]}, ${formatDate(revision.changedAt, 'mediumDate')}: ${formatDate(revision.closeDate, 'mediumDate')}`}
              className={clsx(
                'absolute size-3.5 -translate-1/2 cursor-default rounded-full border-2 border-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500',
                DIRECTION_STYLES[revision.direction].dot,
                active === index && 'ring-2 ring-neutral-900/20',
              )}
              style={{ left: `${x(revision.changedAt)}%`, top: `${y(revision.closeDate)}%` }}
              onPointerDown={(event) => (lastPointerType.current = event.pointerType)}
              onPointerEnter={(event: PointerEvent) => event.pointerType === 'mouse' && setActive(index)}
              onPointerLeave={(event: PointerEvent) => event.pointerType === 'mouse' && setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onClick={() => handleClick(index)}
            />
          ))}
          {active !== null && revisions[active] && (
            <Tooltip
              revision={revisions[active]}
              left={x(revisions[active].changedAt)}
              top={y(revisions[active].closeDate)}
            />
          )}
        </div>
      </div>
      <div className="relative ml-18 h-5" aria-hidden="true">
        {axisDates(...domain.updated).map((date, index) => (
          <span
            key={date}
            className={clsx(
              'absolute top-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap text-neutral-600',
              index % 2 === 1 && 'hidden @sm/chart:block',
            )}
            style={{ left: `${x(date)}%` }}
          >
            {formatDate(date, 'shortMonthDay')}
          </span>
        ))}
      </div>
      <p aria-hidden="true" className="ml-18 text-center text-xs font-medium text-neutral-600">
        {LABELS.axisUpdated}
      </p>
    </div>
  )
}

/** CloseDateTooltip: the change, when it was made and the date it set. */
function Tooltip({ revision, left, top }: { revision: CloseDateRevision; left: number; top: number }) {
  const align =
    left < TOOLTIP_EDGE_PERCENT
      ? 'left-0'
      : left > PERCENT - TOOLTIP_EDGE_PERCENT
        ? 'right-0'
        : 'left-(--tooltip-x) -translate-x-1/2'
  const below = top < TOOLTIP_FLIP_PERCENT
  return (
    <div
      role="tooltip"
      className={clsx(
        'pointer-events-none absolute z-10 w-max max-w-[260px] rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 shadow-md',
        align,
        // A narrow chart has no room to centre the tooltip on its dot, so it spans the plot instead.
        '@max-sm/chart:inset-x-0 @max-sm/chart:w-auto @max-sm/chart:max-w-none @max-sm/chart:translate-x-0',
        below ? 'mt-3' : '-mt-3 -translate-y-full',
      )}
      style={{ top: `${top}%`, ['--tooltip-x' as string]: `${left}%` }}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span
          className={clsx(
            'shrink-0 rounded px-1.5 text-xs font-medium whitespace-nowrap',
            DIRECTION_STYLES[revision.direction].badge,
          )}
        >
          {LABELS.directions[revision.direction]}
          {revision.daysDifference !== null && ` ${formatDaysBadge(revision.daysDifference)}`}
        </span>
        <span className="text-xs text-neutral-600">
          {LABELS.updatedOn} {formatDate(revision.changedAt, 'mediumDate')}
        </span>
      </div>
      <p className="mt-1 text-xs text-neutral-600">
        {LABELS.newCloseDate}{' '}
        <span className="font-medium text-neutral-900">{formatDate(revision.closeDate, 'mediumDate')}</span>
      </p>
    </div>
  )
}

/** The chart as a table, for screen readers. */
function ChartTable({ revisions, copy }: { revisions: CloseDateRevision[]; copy: CorePropertiesCopy }) {
  return (
    <table className="sr-only">
      <caption>{copy.chartLabel}</caption>
      <thead>
        <tr>
          <th scope="col">{copy.tableUpdated}</th>
          <th scope="col">{copy.tableCloseDate}</th>
          <th scope="col">{copy.tableChange}</th>
        </tr>
      </thead>
      <tbody>
        {revisions.map((revision) => (
          <tr key={revision.changedAt}>
            <td>{formatDate(revision.changedAt, 'mediumDate')}</td>
            <td>{formatDate(revision.closeDate, 'mediumDate')}</td>
            <td>
              {LABELS.directions[revision.direction]}
              {revision.daysDifference !== null && ` ${formatDaysBadge(revision.daysDifference)}`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
