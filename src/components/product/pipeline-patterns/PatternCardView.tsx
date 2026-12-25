'use client'

import { PipelinePatternCardLabel, type PipelinePatternCardKey } from '@/lib/demo-data/app-types.generated'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { useId, useRef, useState } from 'react'
import { DetailsLayout } from '../shared/DetailsLayout'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import type { PatternCardData } from './cards'
import { APP_LABELS, PATTERN_ICONS } from './labels'
import { PatternCard } from './PatternCard'
import { PatternDeals } from './PatternDeals'

/** One pattern's card on its own, for the pattern's help page. Its deals open next to it. */
interface PatternCardViewProps {
  patternKey: PipelinePatternCardKey
  /** The card in each sample pipeline. */
  pipelines: { id: string; name: string; card: PatternCardData }[]
  copy: PipelinePatternsCopy
}

export function PatternCardView({ patternKey, pipelines, copy }: PatternCardViewProps) {
  const [pipelineId, setPipelineId] = useState(pipelines[0]!.id)
  const [isOpen, setIsOpen] = useState(false)
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)

  const { card } = pipelines.find((pipeline) => pipeline.id === pipelineId) ?? pipelines[0]!
  const title = PipelinePatternCardLabel[patternKey]

  // On narrow cards the deals replace the card, so move focus with them instead of losing it.
  const open = () => {
    setIsOpen(true)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const close = () => {
    setIsOpen(false)
    requestAnimationFrame(() => openRef.current?.focus())
  }

  return (
    <div className="@container">
      <SampleDealSwitcher
        label={copy.switcherLabel}
        options={pipelines.map(({ id, name }) => ({ id, label: name }))}
        selectedId={pipelineId}
        onSelect={setPipelineId}
      />
      <DetailsLayout
        columnsClass="@2xl:grid-cols-[21rem_minmax(0,1fr)]"
        // The extra div keeps the card its own height next to a long list of deals.
        list={
          <div>
            <PatternCard card={card} copy={copy} onOpen={open} openRef={openRef} isOpen={isOpen} />
          </div>
        }
        details={
          isOpen
            ? { title, icon: PATTERN_ICONS[patternKey], content: <PatternDeals deals={card.deals} copy={copy} /> }
            : null
        }
        emptyText={copy.emptyDetails}
        backLabel={APP_LABELS.pipeline}
        closeLabel={copy.closeDetails}
        onClose={close}
        titleId={titleId}
        titleRef={titleRef}
      />
    </div>
  )
}
