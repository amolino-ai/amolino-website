import { PipelinePatternCardLabel } from '@/lib/demo-data/app-types.generated'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, InformationCircleIcon } from '@heroicons/react/16/solid'
import { clsx } from 'clsx'
import type { Ref } from 'react'
import type { CardChange, PatternCardData } from './cards'
import { APP_LABELS, CARD_TEXT, EMPTY_CARD_TEXT, PATTERN_ICONS } from './labels'
import { PatternChart } from './PatternChart'

/** One pattern's card on the Pipeline page (PipelineCards/<Pattern>Card.tsx). Its arrow shows the deals behind it. */
interface PatternCardProps {
  card: PatternCardData
  copy: PipelinePatternsCopy
  onOpen: () => void
  /** The arrow, so focus can come back to it when the deals close. */
  openRef: Ref<HTMLButtonElement>
  isOpen?: boolean
}

export function PatternCard({ card, copy, onOpen, openRef, isOpen }: PatternCardProps) {
  const title = PipelinePatternCardLabel[card.key]
  const Icon = PATTERN_ICONS[card.key]
  const text = CARD_TEXT[card.key]
  const empty = EMPTY_CARD_TEXT[card.key]

  return (
    <div className="flex h-full flex-col rounded-xl bg-neutral-50 ring-1 ring-neutral-200">
      <div className="flex items-center gap-2 px-3 py-2">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-neutral-600" />
        <p className="text-sm font-medium text-neutral-900">{title}</p>
        <InfoTip text={text.info} />
        <button
          ref={openRef}
          type="button"
          aria-label={APP_LABELS.openPattern(title)}
          aria-pressed={isOpen}
          onClick={onOpen}
          className={clsx(
            'ml-auto rounded-md p-1.5 ring-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
            isOpen
              ? 'bg-primary-50 text-primary-700 ring-primary-300'
              : 'bg-white text-neutral-600 ring-neutral-200 hover:bg-neutral-100',
          )}
        >
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="flex min-h-72 flex-1 flex-col rounded-xl bg-white p-4 ring-1 ring-neutral-200">
        {card.deals.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center">
            <Icon aria-hidden="true" className="mb-2 size-10 text-neutral-300" />
            <p className="text-sm font-medium text-neutral-900">{empty.title}</p>
            <p className="text-xs text-neutral-600">{empty.description}</p>
          </div>
        ) : (
          <PatternCardBody card={card} copy={copy} />
        )}
      </div>
    </div>
  )
}

/** A card's numbers, chart and total. Nothing here is interactive, so the page's wireframe can use it inside a link. */
export function PatternCardBody({ card, copy }: Pick<PatternCardProps, 'card' | 'copy'>) {
  const text = CARD_TEXT[card.key]
  return (
    <>
      <dl className="flex flex-wrap gap-x-6 gap-y-3">
        {card.metrics.map((metric) => (
          <div key={metric.label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-neutral-600">{metric.label}</dt>
            <dd className="flex items-center gap-1.5 text-lg font-medium text-neutral-900">
              {metric.value}
              {metric.change && <ChangeBadge change={metric.change} />}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 mb-4 flex-1">
        <p className="text-xs text-neutral-600">{text.chart}</p>
        <PatternChart chart={card.chart} title={text.chart} copy={copy} />
      </div>
      <p className="flex flex-wrap justify-between gap-x-2 rounded-md px-2 py-1.5 text-xs whitespace-nowrap ring-1 ring-neutral-200">
        <span className="text-neutral-600">{APP_LABELS.footer}</span>
        <span className="font-medium text-neutral-900">{card.footer}</span>
      </p>
    </>
  )
}

function ChangeBadge({ change }: { change: CardChange }) {
  const Arrow = change.isUp ? ArrowUpIcon : ArrowDownIcon
  return (
    <>
      <span
        className={clsx(
          'flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs',
          change.isGood ? 'bg-success-50 text-success-800' : 'bg-error-50 text-error-800',
        )}
      >
        <Arrow aria-hidden="true" className="size-3" />
        {change.text}
      </span>
      <span className="text-xs font-normal text-neutral-600">{APP_LABELS.lastWeek}</span>
    </>
  )
}

/** The (i) next to a card's name. Its text shows on hover and on focus, which a tap gives it on a phone. */
function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative flex">
      <button
        type="button"
        aria-label={text}
        className="rounded-full text-neutral-500 focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        <InformationCircleIcon aria-hidden="true" className="size-4" />
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full left-1/2 z-10 mt-1 hidden w-48 -translate-x-1/2 rounded-md bg-neutral-900 px-2 py-1.5 text-xs text-white group-focus-within:block group-hover:block"
      >
        {text}
      </span>
    </span>
  )
}
