'use client'

import type { IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { HeartIcon, NoSymbolIcon, ShieldExclamationIcon, SignalIcon } from '@heroicons/react/24/outline'
import { useId, useRef, useState, type ComponentType, type SVGProps } from 'react'
import { DetailsLayout } from '../shared/DetailsLayout'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import { ActivityPanel } from './ActivityPanel'
import { BlockersPanel } from './BlockersPanel'
import { CompetitorsPanel } from './CompetitorsPanel'
import { HealthPanel } from './HealthPanel'
import { IndicatorRows } from './IndicatorRows'
import { APP_LABELS, IndicatorKey } from './labels'

/**
 * Interactive copy of the Indicators section on the app's opportunity page, with the drawers each row opens.
 * Mirrors app/web/components/pages/OpportunityDetailsPage/CompassTab/Details/IndicatorsContent.
 *
 * The details open inside the card (DetailsLayout), not in a drawer. The switcher above is website-only, so readers
 * can compare a healthy deal, a critical one and a missed one.
 */

/** Drawer title icons: IndicatorsContent.tsx drawerItems and CompassTab.tsx (Activity). */
const PANEL_ICONS: Record<IndicatorKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  [IndicatorKey.Health]: HeartIcon,
  [IndicatorKey.Blockers]: NoSymbolIcon,
  [IndicatorKey.Competitors]: ShieldExclamationIcon,
  [IndicatorKey.Activity]: SignalIcon,
}

interface OpportunityIndicatorsProps {
  /** The switcher's opportunities, in the order of copy.opportunities. */
  opportunities: IndicatorOpportunity[]
  /** The sample's "today". */
  asOf: string
  copy: OpportunityIndicatorsCopy
  /** The indicator whose details are open to start with, if any. */
  initialPanel?: IndicatorKey
}

export function OpportunityIndicators({ opportunities, asOf, copy, initialPanel }: OpportunityIndicatorsProps) {
  const [selectedId, setSelectedId] = useState(opportunities[0]!.id)
  const [openPanel, setOpenPanel] = useState<IndicatorKey | null>(initialPanel ?? null)
  const panelTitleId = useId()

  const titleRef = useRef<HTMLHeadingElement>(null)
  const rowRefs = useRef<Partial<Record<IndicatorKey, HTMLButtonElement | null>>>({})

  const opportunity = opportunities.find((o) => o.id === selectedId) ?? opportunities[0]!

  // On narrow cards the details replace the rows, so move focus with them instead of losing it.
  const openDetails = (key: IndicatorKey) => {
    setOpenPanel(key)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const closePanel = () => {
    const closing = openPanel
    setOpenPanel(null)
    if (closing) requestAnimationFrame(() => rowRefs.current[closing]?.focus())
  }

  return (
    <div className="@container">
      <SampleDealSwitcher
        label={copy.switcherLabel}
        options={copy.opportunities}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <p className="mt-3 text-sm font-semibold text-neutral-900">{opportunity.displayName}</p>

      <DetailsLayout
        list={
          <IndicatorRows
            opportunity={opportunity}
            openPanel={openPanel}
            onOpen={openDetails}
            rowRef={(key) => (node) => {
              rowRefs.current[key] = node
            }}
            copy={copy}
          />
        }
        details={
          openPanel && {
            title: APP_LABELS.indicators[openPanel],
            icon: PANEL_ICONS[openPanel],
            content: (
              <>
                {openPanel === IndicatorKey.Health && <HealthPanel opportunity={opportunity} asOf={asOf} copy={copy} />}
                {openPanel === IndicatorKey.Blockers && <BlockersPanel blockers={opportunity.blockers} />}
                {openPanel === IndicatorKey.Competitors && <CompetitorsPanel competitors={opportunity.competitors} />}
                {openPanel === IndicatorKey.Activity && <ActivityPanel opportunity={opportunity} copy={copy} />}
              </>
            ),
          }
        }
        emptyText={copy.emptyPanel}
        backLabel={opportunity.displayName}
        closeLabel={copy.closePanel}
        onClose={closePanel}
        titleId={panelTitleId}
        titleRef={titleRef}
      />
    </div>
  )
}
