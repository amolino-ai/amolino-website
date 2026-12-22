'use client'

import type { IndicatorOpportunity, IndicatorPart } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { clsx } from 'clsx'
import { useState, type ReactNode } from 'react'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import { ActivityPanel } from './ActivityPanel'
import { BlockersPanel } from './BlockersPanel'
import { CloseDateBanner } from './CloseDateBanner'
import { CompetitorsPanel } from './CompetitorsPanel'
import { HealthHistoryChart } from './HealthHistoryChart'
import { HealthLevel } from './HealthLevel'
import { HealthPanel } from './HealthPanel'
import { ReasonsSection, SuggestedActionsList } from './Reasons'

interface OpportunityIndicatorPartProps {
  /** Which part of the Indicators widget to show. */
  part: IndicatorPart
  /** The switcher's opportunities, in the order of copy.opportunities. */
  opportunities: IndicatorOpportunity[]
  /** The sample's "today". */
  asOf: string
  copy: OpportunityIndicatorsCopy
}

/** The parts drawn inside the Health panel's padding there, so they get the same padding on their own. */
const PADDED_PARTS: ReadonlySet<IndicatorPart> = new Set(['health-banner', 'health-level', 'health-history'])

function EmptyText({ children }: { children: ReactNode }) {
  return <p className="p-4 text-sm text-neutral-600">{children}</p>
}

/** One part, for one deal. Keyed by deal where the part has state, so switching deals starts it afresh. */
function PartContent({
  part,
  opportunity,
  asOf,
  copy,
}: Omit<OpportunityIndicatorPartProps, 'opportunities'> & {
  opportunity: IndicatorOpportunity
}) {
  switch (part) {
    case 'health':
      return <HealthPanel opportunity={opportunity} asOf={asOf} copy={copy} />
    case 'health-banner':
      return <CloseDateBanner kind={opportunity.banner.kind} closeDate={opportunity.banner.closeDate} />
    case 'health-level':
      return <HealthLevel category={opportunity.category} />
    case 'health-history':
      return (
        <HealthHistoryChart
          key={opportunity.id}
          history={opportunity.healthHistory}
          healthScore={opportunity.healthScore}
          asOf={asOf}
          copy={copy}
        />
      )
    case 'health-reasons':
      return <ReasonsSection key={opportunity.id} reasons={opportunity.reasons} />
    case 'health-actions':
      return <SuggestedActionsList reasons={opportunity.reasons} emptyText={copy.noSuggestedActions} />
    case 'indicators-blockers':
      return opportunity.blockers.length === 0 ? (
        <EmptyText>{copy.noBlockers}</EmptyText>
      ) : (
        <BlockersPanel blockers={opportunity.blockers} />
      )
    case 'indicators-competitors':
      return opportunity.competitors.length === 0 ? (
        <EmptyText>{copy.noCompetitors}</EmptyText>
      ) : (
        <CompetitorsPanel competitors={opportunity.competitors} />
      )
    case 'indicators-activity':
      return <ActivityPanel key={opportunity.id} opportunity={opportunity} copy={copy} />
  }
}

/**
 * One part of the Indicators widget on its own (the whole Health panel, the close-date banner, the health level, the history chart, the
 * reasons, or the Blockers, Competitors or Activity details), with the same sample deal switcher, so an article
 * about that part can show just it. The part sits in the same framed box as the full widget's details; the box
 * is also what the Suggested actions box covers.
 */
export function OpportunityIndicatorPart({ part, opportunities, asOf, copy }: OpportunityIndicatorPartProps) {
  const [selectedId, setSelectedId] = useState(opportunities[0]!.id)
  const opportunity = opportunities.find((o) => o.id === selectedId) ?? opportunities[0]!

  return (
    <div>
      <SampleDealSwitcher
        label={copy.switcherLabel}
        options={copy.opportunities}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <p className="mt-3 text-sm font-semibold text-neutral-900">{opportunity.displayName}</p>
      <div
        className={clsx(
          'relative mt-3 overflow-hidden rounded-xl bg-white ring-1 ring-neutral-950/5',
          PADDED_PARTS.has(part) && 'p-4',
        )}
      >
        <PartContent part={part} opportunity={opportunity} asOf={asOf} copy={copy} />
      </div>
    </div>
  )
}
