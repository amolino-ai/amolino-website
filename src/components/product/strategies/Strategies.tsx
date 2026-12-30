'use client'

import { fillTemplate } from '@/lib/demo-data/fill-template'
import type { StrategiesView } from '@/lib/demo-data/strategies'
import type { StrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { StrategiesPiece } from '@/lib/demo-data/strategies-pieces'
import { ChevronRightIcon } from '@heroicons/react/20/solid'
import { BoltIcon, LightBulbIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useId, useRef, useState } from 'react'
import { DetailsLayout } from '../shared/DetailsLayout'
import { PartPin, usePartOutline } from '../shared/PartsGuide'
import { SampleDealSwitcher } from '../shared/SampleDealSwitcher'
import { ActionDetails, RelatedStrategies } from './ActionDetails'
import { APP_LABELS, StrategiesPart } from './labels'
import { ActionNumber, CategoryBadge, DueDate } from './parts'
import { StrategyDetails } from './StrategyDetails'

/**
 * Interactive copy of an opportunity's Strategies tab and its action plan, which link to each other. In the app the
 * action plan opens in a drawer over the Compass tab; here the switcher above moves between the two.
 */

const PARTS = [
  { id: StrategiesPart.Strategies, label: APP_LABELS.strategies },
  { id: StrategiesPart.ActionPlan, label: APP_LABELS.actionPlan },
] as const

interface StrategiesProps {
  view: StrategiesView
  copy: StrategiesCopy['explore']
  initialPart: StrategiesPart
  /** Start with the first strategy or action open. */
  isFirstOpen?: boolean
}

export function Strategies({ view, copy, initialPart, isFirstOpen = false }: StrategiesProps) {
  const outline = usePartOutline()
  const [part, setPart] = useState(initialPart)
  const startsOpen = (candidate: StrategiesPart) => isFirstOpen && candidate === initialPart
  const [strategyId, setStrategyId] = useState(startsOpen(StrategiesPart.Strategies) ? view.strategies[0]!.id : null)
  const [actionId, setActionId] = useState(startsOpen(StrategiesPart.ActionPlan) ? view.actions[0]!.id : null)
  const titleId = useId()
  const listTitleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const listTitleRef = useRef<HTMLHeadingElement>(null)
  const openerRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const strategyIndex = view.strategies.findIndex((strategy) => strategy.id === strategyId)
  const strategy = view.strategies[strategyIndex]
  const actionIndex = view.actions.findIndex((action) => action.id === actionId)

  // Opening or closing something can hide the button that was clicked, so move focus along with it.
  const focusSoon = (getElement: () => HTMLElement | null | undefined) =>
    requestAnimationFrame(() => getElement()?.focus())
  const openStrategy = (id: string) => {
    setPart(StrategiesPart.Strategies)
    setStrategyId(id)
    focusSoon(() => titleRef.current)
  }
  const openAction = (id: string) => {
    setPart(StrategiesPart.ActionPlan)
    setActionId(id)
    focusSoon(() => titleRef.current)
  }
  const goToActionPlan = () => {
    setPart(StrategiesPart.ActionPlan)
    setActionId(null)
    focusSoon(() => listTitleRef.current)
  }
  const close = () => {
    const closing = part === StrategiesPart.Strategies ? strategyId : actionId
    if (part === StrategiesPart.Strategies) setStrategyId(null)
    else setActionId(null)
    if (closing) focusSoon(() => openerRefs.current[closing])
  }
  const setOpenerRef = (id: string) => (node: HTMLButtonElement | null) => {
    openerRefs.current[id] = node
  }

  const listTitle = (title: string, count: number) => (
    <h3
      id={listTitleId}
      ref={listTitleRef}
      tabIndex={-1}
      className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900 outline-none"
    >
      {title}
      <span className="rounded-full bg-neutral-100 px-1.5 text-xs font-normal text-neutral-700">{count}</span>
    </h3>
  )

  return (
    <div className="@container">
      <SampleDealSwitcher
        label={copy.switcherLabel}
        options={PARTS}
        selectedId={part}
        onSelect={(id) => setPart(PARTS.find((option) => option.id === id)!.id)}
      />
      <p className="mt-3 text-sm text-neutral-600">{view.opportunityName}</p>

      {part === StrategiesPart.Strategies ? (
        <DetailsLayout
          columnsClass="@2xl:grid-cols-[15rem_minmax(0,1fr)]"
          list={
            <div {...outline(StrategiesPiece.StrategyList)}>
              <div className="mb-2 flex items-center">
                <PartPin id={StrategiesPiece.StrategyList} />
                {listTitle(APP_LABELS.strategies, view.strategies.length)}
              </div>
              <ul
                aria-labelledby={listTitleId}
                className="divide-y divide-neutral-200 overflow-hidden rounded-lg ring-1 ring-neutral-200"
              >
                {view.strategies.map((item) => (
                  <li key={item.id}>
                    <button
                      ref={setOpenerRef(item.id)}
                      type="button"
                      aria-pressed={item.id === strategyId}
                      onClick={() => openStrategy(item.id)}
                      className={clsx(
                        'flex w-full flex-col gap-1.5 p-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500',
                        item.id === strategyId ? 'bg-neutral-100' : 'bg-white hover:bg-neutral-50',
                      )}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <CategoryBadge category={item.category} />
                        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
                      </span>
                      <span className="text-sm text-neutral-900">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          }
          details={
            strategy
              ? {
                  title: strategy.title,
                  breadcrumb: fillTemplate(copy.strategyBreadcrumb, { number: strategyIndex + 1 }),
                  icon: LightBulbIcon,
                  content: (
                    <StrategyDetails
                      key={strategy.id}
                      view={view}
                      strategy={strategy}
                      onOpenAction={openAction}
                      onGoToActionPlan={goToActionPlan}
                    />
                  ),
                }
              : null
          }
          emptyText={copy.emptyStrategy}
          backLabel={APP_LABELS.strategies}
          closeLabel={copy.closeStrategy}
          onClose={close}
          titleId={titleId}
          titleRef={titleRef}
        />
      ) : (
        <DetailsLayout
          columnsClass="@2xl:grid-cols-2"
          list={
            <div>
              <div className="mb-2">{listTitle(APP_LABELS.actionPlan, view.actions.length)}</div>
              <ol aria-labelledby={listTitleId} className="flex flex-col gap-2">
                {view.actions.map((action, index) => (
                  <li
                    key={action.id}
                    className={clsx(
                      'flex flex-col gap-2.5 rounded-lg p-3 ring-1',
                      action.id === actionId ? 'bg-neutral-50 ring-primary-300' : 'bg-white ring-neutral-200',
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <ActionNumber number={index + 1} />
                      <p className="flex-1 text-sm font-medium text-neutral-900">{action.title}</p>
                      <button
                        ref={setOpenerRef(action.id)}
                        type="button"
                        aria-label={`${APP_LABELS.openAction}: ${action.title}`}
                        aria-pressed={action.id === actionId}
                        onClick={() => openAction(action.id)}
                        className="rounded-md bg-white p-1 text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-500"
                      >
                        <ChevronRightIcon aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                    <RelatedStrategies view={view} strategyIds={action.strategyIds} onOpenStrategy={openStrategy} />
                    <DueDate due={action.due} />
                  </li>
                ))}
              </ol>
            </div>
          }
          details={
            actionIndex >= 0
              ? {
                  title: APP_LABELS.actionTitle(actionIndex + 1),
                  icon: BoltIcon,
                  content: (
                    <ActionDetails
                      view={view}
                      index={actionIndex}
                      onOpenAction={setActionId}
                      onOpenStrategy={openStrategy}
                    />
                  ),
                }
              : null
          }
          emptyText={copy.emptyAction}
          backLabel={APP_LABELS.actionPlan}
          closeLabel={copy.closeAction}
          onClose={close}
          titleId={titleId}
          titleRef={titleRef}
        />
      )}
    </div>
  )
}
