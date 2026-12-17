'use client'

import {
  CloseDateDirection,
  DATA_SOURCES,
  DataSource,
  getCloseDateRevisions,
  getCloseDateStats,
  getNetSlip,
  type CorePropertiesOpportunity,
} from '@/lib/demo-data/core-properties'
import type { CorePropertiesCopy } from '@/lib/demo-data/core-properties-copy'
import { formatDate } from '@/lib/demo-data/format'
import { ArrowRightIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { useId, useState } from 'react'
import { CloseDateChart, DIRECTION_STYLES } from './CloseDateChart'
import { CORE_PROPERTIES_LABELS as LABELS, formatDaysBadge, formatNetSlipLabel } from './labels'

/**
 * The Close date history drawer (CloseDatePanel.tsx): the original and current close dates, how far the date has
 * slipped, how often it changed, the chart, and the revision log with Amolino's reason for each change. The switch
 * picks whose history to show: Amolino's or the CRM's.
 */

interface CloseDatePanelProps {
  opportunity: CorePropertiesOpportunity
  source: DataSource
  onSelectSource: (source: DataSource) => void
  crmLabel: string
  asOf: string
  copy: CorePropertiesCopy
}

export function CloseDatePanel({ opportunity, source, onSelectSource, crmLabel, asOf, copy }: CloseDatePanelProps) {
  const [showTrendLine, setShowTrendLine] = useState(false)
  const trendId = useId()
  const history = opportunity.sources[source].closeDateHistory
  const revisions = getCloseDateRevisions(history)
  const stats = getCloseDateStats(history)
  const netSlip = getNetSlip(stats.netSlipDays)
  const sourceLabels = { [DataSource.Amolino]: LABELS.amolinoSource, [DataSource.CRM]: crmLabel }

  return (
    <div className="@container/panel flex flex-col gap-4 p-4">
      <dl className="grid grid-cols-3 gap-3 @md/panel:grid-cols-4">
        <Stat label={LABELS.originalClose} value={formatDate(stats.originalClose, 'mediumDate')} />
        <Stat label={LABELS.currentClose} value={formatDate(stats.currentClose, 'mediumDate')} />
        <Stat
          label={LABELS.netSlip}
          value={formatNetSlipLabel(netSlip.unit, netSlip.amount)}
          className={clsx(netSlip.amount > 0 && 'text-error-700', netSlip.amount < 0 && 'text-success-700')}
        />
        {/* CloseDatePanel.tsx hides Revisions on phones. */}
        <Stat label={LABELS.revisions} value={String(stats.revisions)} hiddenOnNarrow />
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" className="inline-flex rounded-md bg-neutral-100 p-0.5 ring-1 ring-neutral-200">
          {DATA_SOURCES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === source}
              onClick={() => onSelectSource(option)}
              className={clsx(
                'rounded px-3 py-0.5 focus-visible:outline-2 focus-visible:outline-primary-500',
                option === source ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600 hover:text-neutral-900',
              )}
            >
              <span className="text-xs font-medium">{sourceLabels[option]}</span>
            </button>
          ))}
        </div>
        <label htmlFor={trendId} className="flex items-center gap-2 text-xs font-medium text-neutral-700">
          <input
            id={trendId}
            type="checkbox"
            checked={showTrendLine}
            onChange={(event) => setShowTrendLine(event.target.checked)}
            className="size-4 rounded border-neutral-300 accent-primary-600"
          />
          {LABELS.trendLine}
        </label>
      </div>

      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
        <LegendItem swatch="h-0.5 w-4 bg-neutral-300" label={LABELS.legend.closeDate} />
        <LegendItem swatch="h-0.5 w-4 bg-primary-500" label={LABELS.legend.timeline} />
        <LegendItem
          swatch={clsx('size-2.5 rounded-full', DIRECTION_STYLES[CloseDateDirection.PulledIn].dot)}
          label={LABELS.legend.pulledIn}
        />
        <LegendItem
          swatch={clsx('size-2.5 rounded-full', DIRECTION_STYLES[CloseDateDirection.PushedOut].dot)}
          label={LABELS.legend.pushedOut}
        />
      </ul>

      <CloseDateChart
        revisions={revisions}
        createdDate={opportunity.createdDate}
        asOf={asOf}
        showTrendLine={showTrendLine}
        copy={copy}
      />

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-neutral-200" />
        <span className="text-xs font-medium tracking-wide text-neutral-600 uppercase">{LABELS.revisionLog}</span>
        <span className="h-px flex-1 bg-neutral-200" />
      </div>

      <ol aria-label={LABELS.revisionLog} className="flex flex-col gap-4">
        {[...revisions].reverse().map((revision) => {
          const isAmolino = source === DataSource.Amolino
          const isInitial = revision.direction === CloseDateDirection.Initial
          return (
            <li key={revision.changedAt} className="flex gap-3">
              <span
                aria-hidden="true"
                className={clsx(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isAmolino ? 'bg-primary-100 text-primary-700' : 'bg-neutral-100 text-neutral-700',
                )}
              >
                {(isAmolino ? LABELS.amolinoSource : LABELS.crmAuthor).charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-medium text-neutral-900">
                    {isInitial
                      ? isAmolino
                        ? LABELS.amolinoInitial
                        : LABELS.crmInitial
                      : isAmolino
                        ? LABELS.amolinoSource
                        : LABELS.crmAuthor}
                  </span>
                  <span className="text-xs text-neutral-600">{formatDate(revision.changedAt, 'mediumDate')}</span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-neutral-900">
                  {revision.previousCloseDate && (
                    <>
                      <span className="text-neutral-600 line-through">
                        {formatDate(revision.previousCloseDate, 'mediumDate')}
                      </span>
                      <ArrowRightIcon aria-hidden="true" className="size-4 text-neutral-400" />
                    </>
                  )}
                  <span className="font-medium">{formatDate(revision.closeDate, 'mediumDate')}</span>
                  <span
                    className={clsx(
                      'rounded px-1.5 text-xs font-medium',
                      isInitial ? 'bg-primary-50 text-primary-700' : DIRECTION_STYLES[revision.direction].badge,
                    )}
                  >
                    {revision.daysDifference === null ? LABELS.initialBadge : formatDaysBadge(revision.daysDifference)}
                  </span>
                </p>
                {revision.reason && <p className="mt-1 text-sm text-neutral-700">{revision.reason}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Stat({
  label,
  value,
  className,
  hiddenOnNarrow = false,
}: {
  label: string
  value: string
  className?: string
  hiddenOnNarrow?: boolean
}) {
  return (
    <div className={clsx('min-w-0', hiddenOnNarrow && 'hidden @md/panel:block')}>
      <dt className="text-xs text-neutral-600">{label}</dt>
      <dd className={clsx('mt-0.5 text-sm font-semibold text-neutral-900', className)}>{value}</dd>
    </div>
  )
}

function LegendItem({ swatch, label }: { swatch: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={swatch} />
      {label}
    </li>
  )
}
