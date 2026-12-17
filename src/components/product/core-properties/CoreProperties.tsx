'use client'

import { DataSource, type CorePropertiesOpportunity } from '@/lib/demo-data/core-properties'
import type { CorePropertiesCopy } from '@/lib/demo-data/core-properties-copy'
import { CalendarDaysIcon } from '@heroicons/react/24/outline'
import { useId, useRef, useState } from 'react'
import { DetailsLayout } from '../shared/DetailsLayout'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import { CloseDatePanel } from './CloseDatePanel'
import { CorePropertiesDisplay } from './CorePropertiesDisplay'
import { CORE_PROPERTIES_LABELS as LABELS } from './labels'

/**
 * The Core properties section of an opportunity page, with its Close date history. The tabs switch between Amolino's
 * values and the CRM's; the close date opens its history inside the card (DetailsLayout). The switcher above is
 * website-only, so readers can compare deals whose close dates moved in different ways.
 */

interface CorePropertiesProps {
  /** The switcher's opportunities, in the order of copy.opportunities. */
  opportunities: CorePropertiesOpportunity[]
  asOf: string
  crmLabel: string
  copy: CorePropertiesCopy
  /** Start with the close date history open. */
  initiallyOpen?: boolean
}

export function CoreProperties({ opportunities, asOf, crmLabel, copy, initiallyOpen = false }: CorePropertiesProps) {
  const [selectedId, setSelectedId] = useState(opportunities[0]!.id)
  const [source, setSource] = useState(DataSource.Amolino)
  const [open, setOpen] = useState(initiallyOpen)
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const closeDateRef = useRef<HTMLButtonElement>(null)

  const opportunity = opportunities.find((o) => o.id === selectedId) ?? opportunities[0]!

  const openHistory = () => {
    setOpen(true)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const closeHistory = () => {
    setOpen(false)
    requestAnimationFrame(() => closeDateRef.current?.focus())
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
          <div className="rounded-xl bg-white p-4 ring-1 ring-neutral-950/5">
            <CorePropertiesDisplay
              activeSource={source}
              properties={opportunity.sources[source]}
              crmLabel={crmLabel}
              onSelectSource={setSource}
              onOpenCloseDate={openHistory}
              closeDateOpen={open}
              closeDateRef={closeDateRef}
            />
          </div>
        }
        details={
          open
            ? {
                title: LABELS.panelTitle,
                icon: CalendarDaysIcon,
                content: (
                  <CloseDatePanel
                    opportunity={opportunity}
                    source={source}
                    onSelectSource={setSource}
                    crmLabel={crmLabel}
                    asOf={asOf}
                    copy={copy}
                  />
                ),
              }
            : null
        }
        emptyText={copy.emptyPanel}
        backLabel={opportunity.displayName}
        closeLabel={copy.closePanel}
        onClose={closeHistory}
        titleId={titleId}
        titleRef={titleRef}
      />
    </div>
  )
}
