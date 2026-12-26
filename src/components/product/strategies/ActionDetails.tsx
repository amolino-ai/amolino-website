'use client'

import type { StrategiesView } from '@/lib/demo-data/strategies'
import { ChevronLeftIcon, ChevronRightIcon, LightBulbIcon } from '@heroicons/react/20/solid'
import { APP_LABELS } from './labels'
import { ActionNumber, ActionParts, DueDate, RELATED_STRATEGY_CLASS, RelatedStrategyLabel } from './parts'

/** The strategies an action helps with, as buttons that open them (StrategyList.tsx). */
export function RelatedStrategies({
  view,
  strategyIds,
  onOpenStrategy,
}: {
  view: StrategiesView
  strategyIds: string[]
  onOpenStrategy: (strategyId: string) => void
}) {
  return (
    <div className="flex items-start gap-1.5">
      <LightBulbIcon aria-hidden="true" className="mt-1 size-4 shrink-0 text-neutral-500" />
      <ul className="flex min-w-0 flex-wrap gap-1.5">
        {view.strategies
          .filter((strategy) => strategyIds.includes(strategy.id))
          .map((strategy) => (
            <li key={strategy.id} className="max-w-full">
              <button
                type="button"
                onClick={() => onOpenStrategy(strategy.id)}
                className={`${RELATED_STRATEGY_CLASS} hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-500`}
              >
                <RelatedStrategyLabel title={strategy.title} />
              </button>
            </li>
          ))}
      </ul>
    </div>
  )
}

const PICKER_BUTTON_CLASS =
  'p-1.5 text-neutral-600 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:text-neutral-300 disabled:hover:bg-transparent'

interface ActionDetailsProps {
  view: StrategiesView
  /** Index of the open action in the plan. */
  index: number
  onOpenAction: (actionId: string) => void
  onOpenStrategy: (strategyId: string) => void
}

/** One action of the plan, with arrows to the ones before and after it. Mirrors Playbook/ActionPlan/ActionDetailsPanel. */
export function ActionDetails({ view, index, onOpenAction, onOpenStrategy }: ActionDetailsProps) {
  const action = view.actions[index]!
  const previous = view.actions[index - 1]
  const next = view.actions[index + 1]

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex w-fit items-center divide-x divide-neutral-200 rounded-lg ring-1 ring-neutral-200">
        <button
          type="button"
          aria-label={APP_LABELS.previousAction}
          disabled={!previous}
          onClick={() => previous && onOpenAction(previous.id)}
          className={`${PICKER_BUTTON_CLASS} rounded-l-lg`}
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
        </button>
        <span aria-live="polite" className="px-3 text-xs text-neutral-700">
          {APP_LABELS.actionPosition(index + 1, view.actions.length)}
        </span>
        <button
          type="button"
          aria-label={APP_LABELS.nextAction}
          disabled={!next}
          onClick={() => next && onOpenAction(next.id)}
          className={`${PICKER_BUTTON_CLASS} rounded-r-lg`}
        >
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </button>
      </div>
      <RelatedStrategies view={view} strategyIds={action.strategyIds} onOpenStrategy={onOpenStrategy} />
      <div className="flex items-center gap-3">
        <ActionNumber number={index + 1} />
        <p className="text-sm font-medium text-neutral-900">{action.title}</p>
      </div>
      <DueDate due={action.due} />
      <ActionParts parts={action.parts} />
    </div>
  )
}
