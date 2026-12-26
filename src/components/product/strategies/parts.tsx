import { formatCurrency, formatDate } from '@/lib/demo-data/format'
import { TextKind, type PastWin, type PlannedAction, type Strategy, type TextPart } from '@/lib/demo-data/strategies'
import {
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  BoltIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
} from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { APP_LABELS } from './labels'

/** What the strategies widgets and wireframes both draw. Nothing here is interactive. */

/** Links to people and past wins look like the app's, but there's nothing for them to open here. */
const TEXT_KIND_CLASSES: Record<TextKind, string | undefined> = {
  [TextKind.Plain]: undefined,
  [TextKind.Person]: 'text-primary-700',
  [TextKind.WonDeal]: 'text-primary-700 underline',
}

export function LinkedText({ parts }: { parts: TextPart[] }) {
  return parts.map((part, index) => (
    <span key={index} className={TEXT_KIND_CLASSES[part.kind]}>
      {part.text}
    </span>
  ))
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className="inline-block max-w-full truncate rounded-full bg-warning-100 px-2 py-0.5 text-xs font-medium text-neutral-800">
      {category}
    </span>
  )
}

/** When a strategy was made and last changed. */
export function StrategyDates({ strategy }: { strategy: Strategy }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
      <span>
        {APP_LABELS.createdAt} <span className="text-neutral-900">{formatDate(strategy.createdAt, 'longDate')}</span>
      </span>
      <span className="flex items-center gap-1">
        <ArrowPathIcon aria-hidden="true" className="size-4 text-neutral-500" />
        {strategy.updatedAgo}
      </span>
    </p>
  )
}

export function StepNumber({ number, isOpen }: { number: number; isOpen: boolean }) {
  return (
    <span
      className={clsx(
        'flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-medium',
        isOpen ? 'bg-tertiary-600 text-white' : 'bg-tertiary-50 text-tertiary-700',
      )}
    >
      {number}
    </span>
  )
}

/** A link from a step to an action. The app shows the due date here as it's stored, e.g. 2026-10-30. */
export function ActionLinkRow({ action }: { action: PlannedAction }) {
  return (
    <span className="flex items-center gap-2 text-xs text-neutral-600">
      <span className="flex shrink-0 items-center gap-1">
        <BoltIcon aria-hidden="true" className="size-4" />
        {APP_LABELS.action}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-neutral-200">
        <span className="min-w-0 flex-1 text-left text-neutral-900">{action.title}</span>
        {action.due && (
          <span className="hidden shrink-0 items-center gap-1 @lg:flex">
            <CalendarDaysIcon aria-hidden="true" className="size-4" />
            {action.due}
          </span>
        )}
        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0" />
      </span>
    </span>
  )
}

/** A won deal that a rationale refers to (RationaleBlock.tsx). */
export function PastWinCard({ win }: { win: PastWin }) {
  return (
    <div className="max-w-sm rounded-lg bg-white p-2.5 text-xs text-neutral-600 ring-1 ring-neutral-200">
      <p className="flex items-start justify-between gap-2 font-medium text-neutral-900">
        {win.displayName}
        <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
      </p>
      <p className="mt-1">
        {formatCurrency(win.value)}
        <span aria-hidden="true"> · </span>
        {formatDate(win.closeDate, 'mediumDate')}
        <span aria-hidden="true"> · </span>
        {win.ownerName}
      </p>
    </div>
  )
}

export function ActionNumber({ number }: { number: number }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-50 text-sm font-medium text-neutral-700 ring-1 ring-neutral-200">
      {number}
    </span>
  )
}

export function DueDate({ due }: { due: string | null }) {
  return (
    <p className="flex items-center gap-1 text-xs text-neutral-600">
      <CalendarDaysIcon aria-hidden="true" className="size-4" />
      {APP_LABELS.due}
      <span className="font-medium text-neutral-900">{due ? formatDate(due, 'monthDay') : APP_LABELS.noDueDate}</span>
    </p>
  )
}

export const RELATED_STRATEGY_CLASS =
  'inline-flex max-w-full items-center gap-1 rounded-md bg-white px-2 py-1 text-left text-xs text-neutral-700 ring-1 ring-neutral-200'

export function RelatedStrategyLabel({ title }: { title: string }) {
  return (
    <>
      <span className="min-w-0 text-xs">{title}</span>
      <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-3.5 shrink-0 text-neutral-500" />
    </>
  )
}

/** The parts of an open action (ActionDetailsPanel.tsx). */
export function ActionParts({ parts }: { parts: PlannedAction['parts'] }) {
  return parts.map((part) => (
    <div key={part.title} className="rounded-lg bg-white p-3 text-sm ring-1 ring-neutral-200">
      <p className="font-medium text-neutral-900">{part.title}</p>
      <p className="mt-1.5 text-neutral-700">{part.description}</p>
    </div>
  ))
}
