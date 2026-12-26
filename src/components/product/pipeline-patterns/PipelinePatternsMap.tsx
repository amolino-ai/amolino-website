import { PipelinePatternCardLabel, type PipelinePatternCardKey } from '@/lib/demo-data/app-types.generated'
import { fillTemplate } from '@/lib/demo-data/fill-template'
import { formatCurrency } from '@/lib/demo-data/format'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { ArrowRightIcon, CalendarIcon, ChevronDownIcon } from '@heroicons/react/16/solid'
import type { ReactNode } from 'react'
import { WireframeBox } from '../shared/WireframeBox'
import type { PipelineView } from './cards'
import { APP_LABELS, CARD_TEXT, PATTERN_ICONS } from './labels'
import { PatternCardBody } from './PatternCard'

/** The header's box, as the ids of the other boxes are their pattern's key. */
const HEADER_PIECE = 'header'

/**
 * A labelled wireframe of the app's Pipeline page, using one sample pipeline: the header, then every group with its
 * cards. Nothing inside a box is interactive. Every box lifts and explains itself on hover (cards use
 * the app's own (i) text), and each card is one link to its pattern's help page.
 */
export function PipelinePatternsMap({ pipeline, copy }: { pipeline: PipelineView; copy: PipelinePatternsCopy }) {
  const { wireframe } = copy
  return (
    <div role="group" aria-label={wireframe.label} className="@container">
      <div className="flex flex-col gap-5">
        <WireframeBox
          piece={HEADER_PIECE}
          name={wireframe.headerName}
          description={wireframe.headerDescription}
          className="block px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <p className="grow basis-full text-base font-semibold @md:basis-0">{pipeline.name}</p>
            <Picker>
              <CalendarIcon aria-hidden="true" className="hidden size-4 text-neutral-500 @md:block" />
              {pipeline.quarterLabel}
            </Picker>
            <Picker>{pipeline.name}</Picker>
          </div>
        </WireframeBox>

        {pipeline.groups.map(({ key: groupKey, patterns, totals }) => (
          <div key={groupKey} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1 text-sm">
              <p className="font-semibold text-neutral-600">
                {APP_LABELS.groupTitle(APP_LABELS.groups[groupKey], patterns.length)}
              </p>
              <p className="text-neutral-600">
                {APP_LABELS.totalValue}{' '}
                <span className="font-medium text-neutral-900">{formatCurrency(totals.totalValue)}</span>
                <span aria-hidden="true"> · </span>
                {APP_LABELS.opportunities} <span className="font-medium text-neutral-900">{totals.count}</span>
              </p>
            </div>
            <div className="grid gap-3 @xl:grid-cols-2">
              {patterns.map((key) => (
                <PatternBox key={key} patternKey={key} pipeline={pipeline} copy={copy} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** One of the header's dropdowns. */
function Picker({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm whitespace-nowrap text-neutral-700 ring-1 ring-neutral-200">
      {children}
      <ChevronDownIcon aria-hidden="true" className="size-4" />
    </span>
  )
}

function PatternBox({
  patternKey,
  pipeline,
  copy,
}: {
  patternKey: PipelinePatternCardKey
  pipeline: PipelineView
  copy: PipelinePatternsCopy
}) {
  const title = PipelinePatternCardLabel[patternKey]
  const Icon = PATTERN_ICONS[patternKey]
  const link = {
    href: copy.wireframe.helpPages[patternKey],
    label: fillTemplate(copy.wireframe.linkLabel, { pattern: title }),
  }
  return (
    <WireframeBox
      piece={patternKey}
      name={title}
      description={CARD_TEXT[patternKey].info}
      link={link}
      className="flex flex-col p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-neutral-600" />
        <p className="flex-1 text-sm font-medium">{title}</p>
        <span aria-hidden="true" className="rounded-md p-1 text-neutral-600 ring-1 ring-neutral-200">
          <ArrowRightIcon className="size-4" />
        </span>
      </div>
      <PatternCardBody card={pipeline.cards[patternKey]} copy={copy} />
    </WireframeBox>
  )
}
