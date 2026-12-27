'use client'

import type { Situation, SituationsView } from '@/lib/demo-data/sample-situations'
import { ArrowDownIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { useState, type MouseEvent } from 'react'
import { ExplanationSide, WireframeBox } from '../shared/WireframeBox'
import { WIREFRAME_TONE_CLASS, WireframeTone } from '../shared/wireframe-tone'
import { Arrows, getLearningLines, getPlanLines, LessonLines, PathState } from './SituationsLines'

/**
 * How past deals become an action plan. The top half is the past: deals the team won, and the situations they faced. The
 * bottom half is one open deal: the same situations, a strategy for each, and one action plan. There is nothing to click,
 * but every box lifts and explains itself on hover. Website-only: the app has no such screen.
 *
 * Pointing at anything also lights up its path and fades the rest: the past deal, what the team did there, the step it
 * became, the action that covers the step, and the lines between them. Every part knows the lessons it belongs to, and
 * two parts are on the same path when they share one.
 *
 * On wide cards each situation is a column, with its strategy right below it. A line joins what the team did in a past
 * deal to the step it became. For that, both halves and the lines share the rows of one grid:
 *
 *    1 past title · 2 deals · 3 arrows · 4 situation · 5 lesson 1 · 6 lesson 2 · 7 padding · 8 space between the halves
 *    9 open deal title · 10 strategy · 11 step 1 · 12 step 2 · 13 arrows · 14 action plan
 *
 * On narrow cards everything is stacked without lines, and each step names its past deal.
 *
 * Colors have one meaning each, explained in the legend: orange for situations (darker for the open deal's), purple for
 * strategies and their steps, and teal for actions.
 */
export function SituationsMap({ view }: { view: SituationsView }) {
  const { past, openDeal, labels, pastDeals, situations, actionPlan } = view
  /** The ids of the lessons being pointed at, separated by spaces as in the data-lessons attributes. */
  const [pointedLessons, setPointedLessons] = useState('')

  const getState = (lessonIds: string[]) => {
    if (!pointedLessons) return PathState.Normal
    const pointedIds = pointedLessons.split(' ')
    return lessonIds.some((id) => pointedIds.includes(id)) ? PathState.Lit : PathState.Faded
  }
  /** Makes an element part of the paths of the given lessons. */
  const partOf = (lessonIds: string[], className: string) => {
    const state = getState(lessonIds)
    return {
      'data-lessons': lessonIds.join(' '),
      'data-path': state,
      className: clsx(className, PART_CLASS, PART_STATE_CLASS[state]),
    }
  }
  const pointAt = ({ target }: MouseEvent) => {
    const part = target instanceof Element ? target.closest<HTMLElement>('[data-lessons]') : null
    setPointedLessons(part?.dataset.lessons ?? '')
  }

  return (
    <div
      role="group"
      aria-label={view.label}
      className="@container"
      onMouseOver={pointAt}
      onMouseLeave={() => setPointedLessons('')}
    >
      <Legend {...view.legend} />
      <div className="flex flex-col gap-2 @xl:grid @xl:grid-cols-3 @xl:grid-rows-[repeat(6,auto)_1.25rem_1.5rem_repeat(6,auto)] @xl:gap-0">
        <div className={clsx(HALF_CLASS, 'bg-neutral-50 ring-neutral-200 @xl:row-span-7 @xl:row-start-1')}>
          <HalfTitle {...past} className="@xl:col-span-full" />
          <div className="grid grid-cols-2 gap-2 @xl:col-span-3 @xl:mx-5 @xl:grid-cols-6">
            {pastDeals.map((deal) => (
              <WireframeBox
                key={deal.id}
                piece={deal.id}
                name={deal.name}
                description={deal.explanation}
                tone={deal.lessonIds.length > 0 ? WireframeTone.White : WireframeTone.Dashed}
                className="grid"
              >
                <div {...partOf(deal.lessonIds, 'rounded-lg px-2.5 py-2')}>
                  <p className={clsx('text-sm', deal.lessonIds.length > 0 ? 'font-semibold' : 'text-neutral-600')}>
                    {deal.name}
                  </p>
                  {deal.details.map((line) => (
                    <p key={line} className="text-xs text-neutral-600">
                      {line}
                    </p>
                  ))}
                </div>
              </WireframeBox>
            ))}
          </div>
          <Arrows lines={getLearningLines(view)} getState={getState} />

          {situations.map((situation, index) => (
            <WireframeBox
              key={situation.id}
              piece={situation.id}
              name={situation.name}
              description={situation.explanation}
              explanationSide={ExplanationSide.Right}
              tone={WireframeTone.Orange}
              className={clsx(COLUMN_BOX_CLASS, COLUMN_START_CLASS[index], '@xl:row-start-4')}
            >
              <div {...partOf(getLessonIds(situation), 'rounded-t-lg px-3 py-2')}>
                <BoxLabel text={labels.situation} />
                <p className="text-sm font-semibold text-secondary-900">{situation.name}</p>
                <p className="text-xs text-secondary-800">{situation.effect}</p>
              </div>
              {situation.lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  {...partOf([lesson.id], 'border-t border-secondary-200 bg-white px-3 py-2 last:rounded-b-lg')}
                >
                  <p className="text-xs font-semibold text-neutral-900">{lesson.dealName}</p>
                  <p className="text-xs text-neutral-700">{lesson.whatWorked}</p>
                </div>
              ))}
            </WireframeBox>
          ))}
        </div>

        <ArrowDownIcon aria-hidden="true" className="mx-auto size-5 text-neutral-400 @xl:hidden" />

        <div className={clsx(HALF_CLASS, 'bg-primary-50 ring-primary-200 @xl:row-span-6 @xl:row-start-9 @xl:pb-5')}>
          <HalfTitle {...openDeal} className="@xl:col-start-1" />
          {situations.map((situation, index) => (
            <WireframeBox
              key={situation.id}
              piece={getStrategyPiece(situation)}
              name={labels.strategy}
              description={situation.strategyExplanation}
              explanationSide={ExplanationSide.Right}
              tone={WireframeTone.Purple}
              className={clsx(COLUMN_BOX_CLASS, COLUMN_START_CLASS[index], '@xl:row-start-2')}
            >
              <div className="flex flex-col">
                <div {...partOf(getLessonIds(situation), clsx('rounded-t-lg px-3 py-2', CURRENT_SITUATION_CLASS))}>
                  <p className="text-xs font-semibold text-secondary-900">{situation.nameAgain}</p>
                  <p className="text-xs text-neutral-900">{situation.now}</p>
                </div>
                <div {...partOf(getLessonIds(situation), 'grow px-3 py-2')}>
                  <BoxLabel text={labels.strategy} />
                  <p className="text-sm font-semibold text-tertiary-900">{situation.strategy}</p>
                </div>
              </div>
              {situation.lessons.map((lesson, lessonIndex) => (
                <div
                  key={lesson.id}
                  {...partOf(
                    [lesson.id],
                    'flex gap-1.5 border-t border-tertiary-200 px-3 py-2 text-xs last:rounded-b-lg',
                  )}
                >
                  <span className="w-3.5 shrink-0 text-neutral-600">{lessonIndex + 1}.</span>
                  <div>
                    <p className="text-neutral-900">{lesson.step}</p>
                    <p className="mt-0.5 font-semibold text-tertiary-800">{lesson.stepSource}</p>
                  </div>
                </div>
              ))}
            </WireframeBox>
          ))}
          <Arrows lines={getPlanLines(view)} getState={getState} />

          <WireframeBox
            piece={ACTION_PLAN_PIECE}
            name={labels.actionPlan}
            description={actionPlan.explanation}
            explanationSide={ExplanationSide.Bottom}
            className="block px-3 py-2.5 @xl:col-span-3 @xl:mx-5"
          >
            <p className="text-sm font-semibold">{labels.actionPlan}</p>
            <p className="text-xs text-neutral-600">{labels.actionPlanDescription}</p>
            <ol className="mt-2.5 grid gap-2 @xl:grid-cols-2">
              {actionPlan.actions.map((action, index) => (
                <li
                  key={action.title}
                  {...partOf(action.lessonIds, clsx('flex gap-1.5 rounded-lg px-3 py-2 text-xs', ACTION_CLASS))}
                >
                  <span className="w-3.5 shrink-0 text-neutral-600">{index + 1}.</span>
                  <div>
                    <p className="text-neutral-900">{action.title}</p>
                    <p className="mt-0.5 text-secondary-800">{action.situations.join(' · ')}</p>
                  </div>
                </li>
              ))}
            </ol>
          </WireframeBox>
        </div>

        {situations.map((situation, index) => (
          <LessonLines
            key={situation.id}
            columnClassName={COLUMN_START_CLASS[index]!}
            states={situation.lessons.map(({ id }) => getState([id]))}
          />
        ))}
      </div>
    </div>
  )
}

/** The action plan's box. The other boxes use the ids in the sample file. */
const ACTION_PLAN_PIECE = 'action-plan'
const getStrategyPiece = ({ id }: Situation) => `${id}-strategy`
const getLessonIds = ({ lessons }: Situation) => lessons.map(({ id }) => id)

/** Only the text fades, so the colors keep matching the legend. */
const PART_CLASS = '*:transition-opacity *:duration-200'
const PART_STATE_CLASS: Record<PathState, string> = {
  [PathState.Normal]: '',
  [PathState.Lit]: 'outline-2 -outline-offset-2 outline-primary-500',
  [PathState.Faded]: '*:opacity-40',
}

const CURRENT_SITUATION_CLASS = 'bg-secondary-200'
const ACTION_CLASS = 'bg-teal-50 ring-1 ring-teal-400'

/** What the colors mean. The swatches use the same classes as the boxes, so they always match. */
function Legend({ label, pastSituation, currentSituation, strategyStep, actionStep }: SituationsView['legend']) {
  const colors = [
    { text: pastSituation, className: WIREFRAME_TONE_CLASS[WireframeTone.Orange] },
    { text: currentSituation, className: clsx(CURRENT_SITUATION_CLASS, 'ring-1 ring-secondary-300') },
    { text: strategyStep, className: WIREFRAME_TONE_CLASS[WireframeTone.Purple] },
    { text: actionStep, className: ACTION_CLASS },
  ]
  return (
    <ul aria-label={label} className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5">
      {colors.map(({ text, className }) => (
        <li key={text} className="flex items-center gap-1.5 text-xs text-neutral-700">
          <span aria-hidden="true" className={clsx('size-3.5 shrink-0 rounded', className)} />
          {text}
        </li>
      ))}
    </ul>
  )
}

/**
 * One half of the wireframe. On wide cards it uses the rows and columns of the whole wireframe. Both halves
 * need a fixed row and column there, because the browser places the lines first and would put the halves after them.
 */
const HALF_CLASS =
  'flex flex-col gap-3 rounded-xl p-3 ring-1 @xl:col-span-full @xl:grid @xl:grid-cols-subgrid @xl:grid-rows-subgrid @xl:gap-0 @xl:p-0'
/** A box in one column, with a row for its heading and one for each lesson. The margin leaves room for the lines. */
const COLUMN_BOX_CLASS = 'block @xl:mx-5 @xl:row-span-3 @xl:grid @xl:grid-rows-subgrid'
const COLUMN_START_CLASS = ['@xl:col-start-1', '@xl:col-start-2', '@xl:col-start-3']

interface HalfTitleProps {
  title: string
  description: string
  /** Its columns on wide cards. The open deal's stays in the first one, so the lines don't run through it. */
  className: string
}

function HalfTitle({ title, description, className }: HalfTitleProps) {
  return (
    <div className={clsx('@xl:mx-5 @xl:py-3', className)}>
      <p className="text-base font-semibold text-neutral-900">{title}</p>
      <p className="text-xs text-neutral-600">{description}</p>
    </div>
  )
}

function BoxLabel({ text }: { text: string }) {
  return <p className="text-xs text-neutral-600">{text}</p>
}
