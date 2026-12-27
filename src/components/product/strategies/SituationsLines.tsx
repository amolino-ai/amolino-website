import type { SituationsView } from '@/lib/demo-data/sample-situations'
import { ArrowDownIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'

/** The lines and arrows between the boxes of SituationsMap. */

/** Whether a line or a part of a box is on the path the reader is pointing at. */
export enum PathState {
  /** Nothing is pointed at. */
  Normal = 'normal',
  Lit = 'lit',
  /** Something else is pointed at. */
  Faded = 'faded',
}

/** A line's color and width. The width is a variable, because borders and SVG strokes both use it. */
const LINE_STATE_CLASS: Record<PathState, string> = {
  [PathState.Normal]: 'border-neutral-400 text-neutral-400 [--line:1.5px]',
  [PathState.Lit]: 'z-10 border-primary-500 text-primary-500 [--line:2.5px]',
  [PathState.Faded]: 'border-neutral-200 text-neutral-200 [--line:1.5px]',
}
const LINE_CLASS = 'pointer-events-none hidden w-3 transition-colors duration-200 @xl:block'
const STROKE = { fill: 'none', stroke: 'currentColor', style: { strokeWidth: 'var(--line)' } } as const

interface LessonLinesProps {
  columnClassName: string
  /** The states of the first and the second lesson's line. */
  states: PathState[]
}

/**
 * The lines from a column's two lessons to the steps they became: the first runs down the left of the column, and the
 * second down the right. Each is drawn in three parts: out of the lesson's row, down the rows between, and into the step's.
 */
export function LessonLines({ columnClassName, states }: LessonLinesProps) {
  const [leftState = PathState.Normal, rightState = PathState.Normal] = states
  const left = clsx(
    LINE_CLASS,
    LINE_STATE_CLASS[leftState],
    columnClassName,
    'ml-2 justify-self-start border-l-(length:--line)',
  )
  const right = clsx(
    LINE_CLASS,
    LINE_STATE_CLASS[rightState],
    columnClassName,
    'mr-2 justify-self-end border-r-(length:--line)',
  )
  return (
    <>
      <span
        aria-hidden="true"
        className={clsx(left, 'row-start-5 h-1/2 self-end rounded-tl-lg border-t-(length:--line)')}
      />
      <span aria-hidden="true" data-path={leftState} className={clsx(left, 'row-start-6 row-end-11')} />
      <span
        aria-hidden="true"
        className={clsx(left, 'relative row-start-11 h-1/2 self-start rounded-bl-lg border-b-(length:--line)')}
      >
        <ArrowHead className="right-0.5 -bottom-[5.75px]" />
      </span>

      <span
        aria-hidden="true"
        className={clsx(right, 'row-start-6 h-1/2 self-end rounded-tr-lg border-t-(length:--line)')}
      />
      <span aria-hidden="true" data-path={rightState} className={clsx(right, 'row-start-7 row-end-12')} />
      <span
        aria-hidden="true"
        className={clsx(right, 'relative row-start-12 h-1/2 self-start rounded-br-lg border-b-(length:--line)')}
      >
        <ArrowHead className="-bottom-[5.75px] left-0.5 rotate-180" />
      </span>
    </>
  )
}

/** Points right, unless it's turned. Its color and width come from its line. */
function ArrowHead({ className, style }: { className: string; style?: { left: string } }) {
  return (
    <svg viewBox="0 0 6 10" className={clsx('absolute h-2.5 w-1.5', className)} style={style}>
      <path d="M1 1 L5 5 L1 9" strokeLinecap="round" {...STROKE} />
    </svg>
  )
}

const PERCENT = 100
/** How far apart arrows that share a box are, as a percentage of the width. */
const SHARED_BOX_SPREAD = 5

/** An arrow between two rows of boxes. Both ends are a percentage of the way across. */
export interface ArrowLine {
  from: number
  to: number
  /** The lessons whose path the arrow is on. */
  lessonIds: string[]
}

const getCenter = (index: number, count: number) => ((index + 0.5) / count) * PERCENT
const getSpread = (index: number, count: number) => (index - (count - 1) / 2) * SHARED_BOX_SPREAD

/** The arrows from past deals to situations. Arrows that share a box are moved apart so they don't touch. */
export function getLearningLines({ pastDeals, situations, arrows }: SituationsView): ArrowLine[] {
  return arrows.map((arrow) => {
    const leaving = arrows.filter(({ dealIndex }) => dealIndex === arrow.dealIndex)
    const arriving = arrows.filter(({ situationIndex }) => situationIndex === arrow.situationIndex)
    return {
      from: getCenter(arrow.dealIndex, pastDeals.length) + getSpread(leaving.indexOf(arrow), leaving.length),
      to: getCenter(arrow.situationIndex, situations.length) + getSpread(arriving.indexOf(arrow), arriving.length),
      lessonIds: arrow.lessonIds,
    }
  })
}

/** The arrows from each strategy straight down to the action plan. */
export function getPlanLines({ situations }: SituationsView): ArrowLine[] {
  return situations.map(({ lessons }, index) => {
    const center = getCenter(index, situations.length)
    return { from: center, to: center, lessonIds: lessons.map(({ id }) => id) }
  })
}

interface ArrowsProps {
  lines: ArrowLine[]
  getState: (lessonIds: string[]) => PathState
}

/** The arrows down from one row of boxes to the next, or a single one when everything is stacked. */
export function Arrows({ lines, getState }: ArrowsProps) {
  const drawnLines = lines.map((line) => {
    const state = getState(line.lessonIds)
    return { ...line, key: `${line.from}-${line.to}`, state, stateClassName: LINE_STATE_CLASS[state] }
  })
  return (
    <div aria-hidden="true" className="@xl:relative @xl:col-span-3 @xl:mx-5 @xl:my-1 @xl:h-9">
      <ArrowDownIcon className="mx-auto size-5 text-neutral-400 @xl:hidden" />
      {/* Stretched to the row's width, so the arrowheads are drawn separately to keep their shape. */}
      <svg
        viewBox={`0 0 ${PERCENT} ${PERCENT}`}
        preserveAspectRatio="none"
        className="absolute inset-0 hidden size-full @xl:block"
      >
        {drawnLines.map(({ key, from, to, state, stateClassName }) => (
          <path
            key={key}
            data-path={state}
            d={`M${from} 0 C ${from} 60, ${to} 40, ${to} ${PERCENT}`}
            className={clsx('transition-colors duration-200', stateClassName)}
            vectorEffect="non-scaling-stroke"
            {...STROKE}
          />
        ))}
      </svg>
      {drawnLines.map(({ key, to, stateClassName }) => (
        <ArrowHead
          key={key}
          className={clsx('-bottom-0.5 hidden -translate-x-1/2 rotate-90 @xl:block', stateClassName)}
          style={{ left: `${to}%` }}
        />
      ))}
    </div>
  )
}
