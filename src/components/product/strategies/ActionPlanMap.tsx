import type { StrategiesView } from '@/lib/demo-data/strategies'
import type { StrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { ActionPlanPiece } from '@/lib/demo-data/strategies-pieces'
import { BoltIcon, ChevronLeftIcon, ChevronRightIcon, LightBulbIcon } from '@heroicons/react/20/solid'
import { WireframeBox } from '../shared/WireframeBox'
import { APP_LABELS } from './labels'
import { ActionNumber, ActionParts, DueDate, RELATED_STRATEGY_CLASS, RelatedStrategyLabel } from './parts'

interface ActionPlanMapProps {
  view: StrategiesView
  copy: StrategiesCopy['actionPlanWireframe']
}

/** Shown open in the wireframe, because it has more than one part and strategy. */
const WIREFRAME_ACTION_INDEX = 1

/**
 * Wireframe of the action plan with one action open, in separate boxes laid out like the app. Every box lifts and
 * explains itself on hover, and nothing is interactive.
 */
export function ActionPlanMap({ view, copy }: ActionPlanMapProps) {
  const action = view.actions[WIREFRAME_ACTION_INDEX]!
  const number = WIREFRAME_ACTION_INDEX + 1
  const box = (piece: ActionPlanPiece) => ({ piece, ...copy.pieces[piece] })

  return (
    <div role="group" aria-label={copy.label} className="@container">
      <div className="mx-auto flex max-w-xl flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex flex-1 items-center gap-1.5 text-base font-medium text-neutral-900">
            <BoltIcon aria-hidden="true" className="size-5 text-neutral-600" />
            {APP_LABELS.actionTitle(number)}
          </p>
          <WireframeBox {...box(ActionPlanPiece.Picker)} className="block px-3 py-1.5">
            <p className="flex items-center gap-2 text-xs text-neutral-700">
              <ChevronLeftIcon aria-hidden="true" className="size-4 text-neutral-500" />
              {APP_LABELS.actionPosition(number, view.actions.length)}
              <ChevronRightIcon aria-hidden="true" className="size-4 text-neutral-500" />
            </p>
          </WireframeBox>
        </div>
        <WireframeBox {...box(ActionPlanPiece.RelatedStrategies)} className="block p-3">
          <div className="flex items-start gap-1.5">
            <LightBulbIcon aria-hidden="true" className="mt-1 size-4 shrink-0 text-neutral-500" />
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {view.strategies
                .filter((strategy) => action.strategyIds.includes(strategy.id))
                .map((strategy) => (
                  <span key={strategy.id} className={RELATED_STRATEGY_CLASS}>
                    <RelatedStrategyLabel title={strategy.title} />
                  </span>
                ))}
            </div>
          </div>
        </WireframeBox>
        <WireframeBox {...box(ActionPlanPiece.Action)} className="block p-3">
          <div className="flex items-center gap-3">
            <ActionNumber number={number} />
            <p className="text-sm font-medium">{action.title}</p>
          </div>
        </WireframeBox>
        <WireframeBox {...box(ActionPlanPiece.Due)} className="block p-3">
          <DueDate due={action.due} />
        </WireframeBox>
        <WireframeBox {...box(ActionPlanPiece.Details)} className="block p-3">
          <div className="flex flex-col gap-2">
            <ActionParts parts={action.parts} />
          </div>
        </WireframeBox>
      </div>
    </div>
  )
}
