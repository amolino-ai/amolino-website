'use client'

import { fillTemplate } from '@/lib/demo-data/fill-template'
import type { StrategiesView } from '@/lib/demo-data/strategies'
import type { StrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { clsx } from 'clsx'
import { useId, useState } from 'react'
import { APP_LABELS } from './labels'
import { ActionNumber } from './parts'

/**
 * Shows how the strategies' steps become a shorter action plan: click an action to highlight the steps it covers.
 * Website-only. The app doesn't say which steps an action came from, so the sample data does.
 */
export function StepsToActions({ view, copy }: { view: StrategiesView; copy: StrategiesCopy['stepsToActions'] }) {
  const [selectedId, setSelectedId] = useState(view.actions[0]!.id)
  const actionsId = useId()
  const stepCount = view.strategies.reduce((total, strategy) => total + strategy.steps.length, 0)

  const getActionIndex = (strategyId: string, stepIndex: number) =>
    view.actions.findIndex((action) =>
      action.fromSteps.some((step) => step.strategyId === strategyId && step.stepIndex === stepIndex),
    )

  return (
    <div className="@container">
      <p className="text-sm text-neutral-700">
        {fillTemplate(copy.intro, {
          strategies: view.strategies.length,
          steps: stepCount,
          actions: view.actions.length,
        })}
      </p>
      <div className="mt-4 grid gap-5 @2xl:grid-cols-2">
        {/* First on narrow cards, so the buttons are above what they highlight. */}
        <div className="@2xl:order-last">
          <p id={actionsId} className="text-sm font-semibold text-neutral-900">
            {APP_LABELS.actionPlan}
          </p>
          <ol aria-labelledby={actionsId} className="mt-2 flex flex-col gap-2">
            {view.actions.map((action, index) => {
              const isSelected = action.id === selectedId
              return (
                <li key={action.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(action.id)}
                    className={clsx(
                      'flex w-full items-center gap-2.5 rounded-lg p-3 text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
                      isSelected ? 'bg-primary-50 ring-primary-300' : 'bg-white ring-neutral-200 hover:bg-neutral-50',
                    )}
                  >
                    <ActionNumber number={index + 1} />
                    <span className="text-sm font-medium text-neutral-900">{action.title}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        <div>
          <p className="text-sm font-semibold text-neutral-900">{copy.stepsLabel}</p>
          <div className="mt-2 flex flex-col gap-4">
            {view.strategies.map((strategy) => (
              <div key={strategy.id}>
                <p className="text-xs font-medium text-neutral-600">{strategy.title}</p>
                <ul className="mt-1.5 flex flex-col gap-1.5">
                  {strategy.steps.map((step, stepIndex) => {
                    const actionIndex = getActionIndex(strategy.id, stepIndex)
                    const isCovered = view.actions[actionIndex]?.id === selectedId
                    return (
                      <li
                        key={step.title}
                        data-covered={isCovered}
                        className={clsx(
                          'flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ring-1 transition-colors',
                          isCovered
                            ? 'bg-primary-50 text-neutral-900 ring-primary-300'
                            : 'bg-white text-neutral-600 ring-neutral-200',
                        )}
                      >
                        {step.title}
                        {actionIndex >= 0 && (
                          <span
                            className={clsx(
                              'shrink-0 text-xs',
                              isCovered ? 'font-medium text-primary-700' : 'text-neutral-600',
                            )}
                          >
                            {APP_LABELS.actionTitle(actionIndex + 1)}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
