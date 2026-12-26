'use client'

import { getStrategyActions, type StrategiesView, type Strategy } from '@/lib/demo-data/strategies'
import { ArrowRightIcon, ChevronDownIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { useId, useState } from 'react'
import { APP_LABELS } from './labels'
import { ActionLinkRow, LinkedText, PastWinCard, StepNumber, StrategyDates } from './parts'

interface StrategyDetailsProps {
  view: StrategiesView
  strategy: Strategy
  onOpenAction: (actionId: string) => void
  onGoToActionPlan: () => void
}

/**
 * One strategy: its summary, then its steps, one open at a time. Mirrors StrategiesTab/StrategyDetails in the app.
 * As in the app, every step lists all of the strategy's actions, because an action belongs to a strategy, not a step.
 */
export function StrategyDetails({ view, strategy, onOpenAction, onGoToActionPlan }: StrategyDetailsProps) {
  const [openStep, setOpenStep] = useState<number | null>(0)
  const stepsId = useId()
  const actions = getStrategyActions(view, strategy.id)

  return (
    <div className="flex flex-col gap-4 p-4">
      <StrategyDates strategy={strategy} />
      <div>
        <p className="text-sm text-neutral-600">{APP_LABELS.summary}</p>
        <p className="mt-1 text-sm text-neutral-900">
          <LinkedText parts={strategy.summary} />
        </p>
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-neutral-900">{APP_LABELS.strategy}</p>
          <button
            type="button"
            onClick={onGoToActionPlan}
            className="flex items-center gap-1 rounded-sm text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          >
            <span className="text-sm font-medium">{APP_LABELS.goToActionPlan}</span>
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
        <ol className="mt-2 flex flex-col gap-2">
          {strategy.steps.map((step, index) => {
            const isOpen = index === openStep
            const contentId = `${stepsId}-${index}`
            return (
              <li
                key={step.title}
                className={clsx('rounded-lg ring-1 ring-neutral-200', isOpen ? 'bg-neutral-50' : 'bg-white')}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? contentId : undefined}
                  onClick={() => setOpenStep(isOpen ? null : index)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-primary-500"
                >
                  <StepNumber number={index + 1} isOpen={isOpen} />
                  <span className="flex-1 text-sm font-medium text-neutral-900">{step.title}</span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={clsx('size-5 shrink-0 text-neutral-500', isOpen && 'rotate-180')}
                  />
                </button>
                {isOpen && (
                  <div id={contentId} className="flex flex-col gap-3 px-3 pb-3 @lg:pl-10.5">
                    <p className="text-sm text-neutral-900">
                      <LinkedText parts={step.description} />
                    </p>
                    {actions.length > 0 && (
                      <ul className="flex flex-col gap-1.5">
                        {actions.map((action) => (
                          <li key={action.id}>
                            <button
                              type="button"
                              onClick={() => onOpenAction(action.id)}
                              className="block w-full rounded-lg hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-primary-500"
                            >
                              <ActionLinkRow action={action} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="border-t border-neutral-200 pt-3">
                      <p className="text-sm font-medium text-neutral-900">{APP_LABELS.rationale}</p>
                      <p className="mt-1 text-xs text-neutral-700">
                        <LinkedText parts={step.rationale} />
                      </p>
                      <div className="mt-2 flex flex-col gap-2">
                        {step.pastWins.map((win) => (
                          <PastWinCard key={win.id} win={win} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
