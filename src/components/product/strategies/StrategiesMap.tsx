import { getStrategyActions, type StrategiesView } from '@/lib/demo-data/strategies'
import type { StrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { ActionPlanPiece, StrategiesPiece } from '@/lib/demo-data/strategies-pieces'
import {
  ArrowRightIcon,
  BoltIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  LightBulbIcon,
} from '@heroicons/react/20/solid'
import { WireframeBox } from '../shared/WireframeBox'
import { APP_LABELS } from './labels'
import {
  ActionLinkRow,
  ActionNumber,
  ActionParts,
  CategoryBadge,
  DueDate,
  LinkedText,
  PastWinCard,
  RELATED_STRATEGY_CLASS,
  RelatedStrategyLabel,
  StepNumber,
  StrategyDates,
} from './parts'

/**
 * Wireframes of the Strategies tab and of the action plan, in separate boxes laid out like the app. Nothing inside a
 * box is interactive. Every box lifts and explains itself on hover, and the Strategies tab's are links to help pages.
 */

interface MapProps {
  view: StrategiesView
  copy: StrategiesCopy['wireframe']
}

/** The Strategies tab, with its first strategy and that strategy's first step open. */
export function StrategiesMap({ view, copy }: MapProps) {
  const strategy = view.strategies[0]!
  const [openStep, ...closedSteps] = strategy.steps
  const box = (piece: StrategiesPiece) => ({ piece, ...copy.pieces[piece] })

  return (
    <div role="group" aria-label={copy.label} className="@container">
      <div className="grid items-start gap-4 @2xl:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="px-1 text-sm font-semibold text-neutral-600">{APP_LABELS.strategies}</p>
          <WireframeBox {...box(StrategiesPiece.StrategyList)} className="block p-3">
            <ul className="flex flex-col divide-y divide-neutral-200">
              {view.strategies.map((item) => (
                <li key={item.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                  <span className="flex items-center justify-between gap-2">
                    <CategoryBadge category={item.category} />
                    <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
                  </span>
                  <span className="text-sm">{item.title}</span>
                </li>
              ))}
            </ul>
          </WireframeBox>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1 px-1">
            <p className="text-sm font-semibold text-neutral-900">{strategy.title}</p>
            <StrategyDates strategy={strategy} />
          </div>
          <WireframeBox {...box(StrategiesPiece.Summary)} className="block p-4">
            <p className="text-sm text-neutral-600">{APP_LABELS.summary}</p>
            <p className="mt-1 line-clamp-3 text-sm">
              <LinkedText parts={strategy.summary} />
            </p>
          </WireframeBox>

          <div className="mt-1 flex items-center justify-between gap-3 px-1 text-sm font-medium">
            <p className="text-neutral-900">{APP_LABELS.strategy}</p>
            <p className="flex items-center gap-1 text-primary-700">
              {APP_LABELS.goToActionPlan}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-3 ring-1 ring-neutral-200">
            <WireframeBox {...box(StrategiesPiece.Steps)} className="block p-3">
              <div className="flex items-center gap-2.5">
                <StepNumber number={1} isOpen />
                <p className="flex-1 text-sm font-medium">{openStep!.title}</p>
                <ChevronUpIcon aria-hidden="true" className="size-5 shrink-0 text-neutral-500" />
              </div>
              <p className="mt-2 text-sm">
                <LinkedText parts={openStep!.description} />
              </p>
            </WireframeBox>
            <WireframeBox {...box(StrategiesPiece.Actions)} className="block p-3">
              <div className="flex flex-col gap-2">
                {getStrategyActions(view, strategy.id).map((action) => (
                  <ActionLinkRow key={action.id} action={action} />
                ))}
              </div>
            </WireframeBox>
            <WireframeBox {...box(StrategiesPiece.Rationale)} className="block p-3">
              <p className="text-sm font-medium">{APP_LABELS.rationale}</p>
              <p className="mt-1 text-xs text-neutral-700">
                <LinkedText parts={openStep!.rationale} />
              </p>
              <div className="mt-2 flex flex-col gap-2">
                {openStep!.pastWins.map((win) => (
                  <PastWinCard key={win.id} win={win} />
                ))}
              </div>
            </WireframeBox>
          </div>
          {closedSteps.map((step, index) => (
            <div key={step.title} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 ring-1 ring-neutral-200">
              {/* The open step is number 1. */}
              <StepNumber number={index + 2} isOpen={false} />
              <p className="flex-1 text-sm font-medium text-neutral-900">{step.title}</p>
              <ChevronDownIcon aria-hidden="true" className="size-5 shrink-0 text-neutral-500" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Shown open in the wireframe, because it has more than one part and strategy. */
const WIREFRAME_ACTION_INDEX = 1

/** The action plan, with one action open. */
export function ActionPlanMap({ view, copy }: MapProps) {
  const action = view.actions[WIREFRAME_ACTION_INDEX]!
  const number = WIREFRAME_ACTION_INDEX + 1
  const box = (piece: ActionPlanPiece) => ({ piece, ...copy.actionPlanPieces[piece] })

  return (
    <div role="group" aria-label={copy.actionPlanLabel} className="@container">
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
