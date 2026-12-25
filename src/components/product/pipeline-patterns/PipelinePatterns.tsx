'use client'

import {
  PipelinePatternCardLabel,
  PipelinePriorityGroupKey,
  type PipelinePatternCardKey,
} from '@/lib/demo-data/app-types.generated'
import { formatCurrency } from '@/lib/demo-data/format'
import type { PatternGroupTotals } from '@/lib/demo-data/pipeline-patterns'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { ChevronDownIcon, ChevronRightIcon, PlusIcon } from '@heroicons/react/16/solid'
import { clsx } from 'clsx'
import { useId, useRef, useState } from 'react'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import type { PipelineView } from './cards'
import { APP_LABELS, PATTERN_ICONS } from './labels'
import { PatternCard } from './PatternCard'
import { PatternDeals } from './PatternDeals'

/**
 * Interactive copy of the app's Pipeline page (app/web/components/pages/Pipeline): the three groups of patterns, the
 * numbers beside each and the picker that chooses them. A card's arrow opens its deals in place of the groups, as it
 * opens the pattern's own page in the app.
 */

enum GroupMetric {
  TotalValue = 'totalValue',
  Opportunities = 'opportunities',
  AverageValue = 'averageValue',
}

/** AccordionMetrics.tsx: the numbers a group can show, in order. */
const GROUP_METRICS: Record<GroupMetric, { label: string; format: (totals: PatternGroupTotals) => string }> = {
  [GroupMetric.TotalValue]: {
    label: APP_LABELS.totalValue,
    format: (totals) => formatCurrency(totals.totalValue),
  },
  [GroupMetric.Opportunities]: { label: APP_LABELS.opportunities, format: (totals) => String(totals.count) },
  [GroupMetric.AverageValue]: {
    label: APP_LABELS.averageValue,
    format: (totals) => formatCurrency(totals.averageValue),
  },
}
const DEFAULT_METRICS = [GroupMetric.TotalValue, GroupMetric.Opportunities]

const toggle = <Item,>(items: Item[], item: Item) =>
  items.includes(item) ? items.filter((other) => other !== item) : [...items, item]

export function PipelinePatterns({ pipelines, copy }: { pipelines: PipelineView[]; copy: PipelinePatternsCopy }) {
  const [pipelineId, setPipelineId] = useState(pipelines[0]!.id)
  const [openGroups, setOpenGroups] = useState([PipelinePriorityGroupKey.Decaying])
  const [openPattern, setOpenPattern] = useState<PipelinePatternCardKey | null>(null)
  // Kept here, not in the group, so the choice is still there after opening a pattern and coming back.
  const [metrics, setMetrics] = useState<Partial<Record<PipelinePriorityGroupKey, GroupMetric[]>>>({})
  const titleRef = useRef<HTMLHeadingElement>(null)
  const openRefs = useRef<Partial<Record<PipelinePatternCardKey, HTMLButtonElement | null>>>({})

  const pipeline = pipelines.find((option) => option.id === pipelineId) ?? pipelines[0]!

  const open = (key: PipelinePatternCardKey) => {
    setOpenPattern(key)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const close = () => {
    const closing = openPattern
    setOpenPattern(null)
    if (closing) requestAnimationFrame(() => openRefs.current[closing]?.focus())
  }

  return (
    <div className="@container">
      <SampleDealSwitcher
        label={copy.switcherLabel}
        options={pipelines.map(({ id, name }) => ({ id, label: name }))}
        selectedId={pipelineId}
        onSelect={setPipelineId}
      />
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-base font-semibold text-neutral-900">{pipeline.name}</p>
        <p className="text-sm text-neutral-600">{pipeline.quarterLabel}</p>
      </div>

      {openPattern ? (
        <PatternPage
          title={PipelinePatternCardLabel[openPattern]}
          icon={PATTERN_ICONS[openPattern]}
          titleRef={titleRef}
          onClose={close}
        >
          <PatternDeals deals={pipeline.cards[openPattern].deals} copy={copy} />
        </PatternPage>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {pipeline.groups.map((group) => (
            <PatternGroup
              key={group.key}
              title={APP_LABELS.groupTitle(APP_LABELS.groups[group.key], group.patterns.length)}
              totals={group.totals}
              metrics={metrics[group.key] ?? DEFAULT_METRICS}
              onMetricsChange={(next) => setMetrics((current) => ({ ...current, [group.key]: next }))}
              isOpen={openGroups.includes(group.key)}
              onToggle={() => setOpenGroups((current) => toggle(current, group.key))}
            >
              {group.patterns.map((key) => (
                <li key={key} className="w-[85%] shrink-0 snap-start @2xl:w-auto">
                  <PatternCard
                    card={pipeline.cards[key]}
                    copy={copy}
                    onOpen={() => open(key)}
                    openRef={(node) => {
                      openRefs.current[key] = node
                    }}
                  />
                </li>
              ))}
            </PatternGroup>
          ))}
        </div>
      )}
    </div>
  )
}

interface PatternGroupProps {
  title: string
  totals: PatternGroupTotals
  metrics: GroupMetric[]
  onMetricsChange: (metrics: GroupMetric[]) => void
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}

function PatternGroup({ title, totals, metrics, onMetricsChange, isOpen, onToggle, children }: PatternGroupProps) {
  const cardsId = useId()
  const Chevron = isOpen ? ChevronDownIcon : ChevronRightIcon
  const all = Object.values(GroupMetric)

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-100 px-2 py-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? cardsId : undefined}
          onClick={onToggle}
          className="flex items-center gap-2 rounded-md px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          <Chevron aria-hidden="true" className="size-4 text-neutral-600" />
          <span className="text-sm font-medium text-neutral-900">{title}</span>
        </button>
        <div className="flex items-center rounded-md bg-white text-xs ring-1 ring-neutral-200">
          <dl className="flex flex-wrap divide-neutral-200 border-r border-neutral-200 @2xl:divide-x">
            {all
              .filter((metric) => metrics.includes(metric))
              .map((metric) => (
                <div key={metric} className="flex gap-1.5 px-2 py-1 whitespace-nowrap">
                  <dt className="text-neutral-600">{GROUP_METRICS[metric].label}</dt>
                  <dd className="font-medium text-neutral-900">{GROUP_METRICS[metric].format(totals)}</dd>
                </div>
              ))}
          </dl>
          <Popover className="relative">
            <PopoverButton
              aria-label={APP_LABELS.addMetric}
              className="flex rounded-r-md p-1 text-neutral-600 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-500 data-open:bg-neutral-900 data-open:text-white"
            >
              <PlusIcon aria-hidden="true" className="size-4" />
            </PopoverButton>
            <PopoverPanel className="absolute top-full right-0 z-20 mt-1 w-44 rounded-lg bg-white p-2 shadow-lg ring-1 ring-neutral-200">
              {all.map((metric) => (
                <label
                  key={metric}
                  className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm text-neutral-900 hover:bg-neutral-50"
                >
                  {GROUP_METRICS[metric].label}
                  <input
                    type="checkbox"
                    checked={metrics.includes(metric)}
                    onChange={() => onMetricsChange(toggle(metrics, metric))}
                    className="size-4 accent-primary-600"
                  />
                </label>
              ))}
            </PopoverPanel>
          </Popover>
        </div>
      </div>
      {isOpen && (
        // Side-scrolling cards on phones, like the app's carousel. The padding keeps their outlines from being cut off.
        <ul
          id={cardsId}
          className={clsx(
            'mt-2 flex snap-x gap-3 overflow-x-auto p-px pb-2',
            '@2xl:grid @2xl:grid-cols-2 @2xl:overflow-visible',
          )}
        >
          {children}
        </ul>
      )}
    </section>
  )
}

interface PatternPageProps {
  title: string
  icon: (typeof PATTERN_ICONS)[PipelinePatternCardKey]
  titleRef: React.RefObject<HTMLHeadingElement | null>
  onClose: () => void
  children: React.ReactNode
}

/** The pattern's own page, with the breadcrumb back to the Pipeline page. */
function PatternPage({ title, icon: Icon, titleRef, onClose, children }: PatternPageProps) {
  return (
    <section className="mt-3 rounded-xl bg-white ring-1 ring-neutral-200">
      <div className="border-b border-neutral-200 px-4 py-3">
        <nav className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm text-neutral-600 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-primary-500"
          >
            <span className="text-xs">{APP_LABELS.pipeline}</span>
          </button>
          <ChevronRightIcon aria-hidden="true" className="size-3 text-neutral-400" />
          <span className="text-xs font-medium text-neutral-900">{title}</span>
        </nav>
        <h3
          ref={titleRef}
          tabIndex={-1}
          className="mt-1 flex items-center gap-2 text-lg font-medium text-neutral-900 outline-none"
        >
          <Icon aria-hidden="true" className="size-5 text-neutral-600" />
          {title}
        </h3>
      </div>
      {children}
    </section>
  )
}
