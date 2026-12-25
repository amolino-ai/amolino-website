import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { clsx } from 'clsx'
import { HEALTH_STYLES } from '../opportunity-indicators/labels'
import type { PatternDeal } from './cards'

/** The deals in a pattern and why each one is there. Stands in for the opportunity list a card opens in the app. */
export function PatternDeals({ deals, copy }: { deals: PatternDeal[]; copy: PipelinePatternsCopy }) {
  if (!deals.length) return <p className="px-4 py-8 text-center text-sm text-neutral-600">{copy.noDeals}</p>
  return (
    <ul className="divide-y divide-neutral-100">
      {deals.map((deal) => (
        <li key={deal.id} className="flex flex-col gap-1 px-4 py-3">
          <p className="flex items-baseline justify-between gap-3 text-sm font-medium text-neutral-900">
            <span>{deal.name}</span>
            <span className="shrink-0">{deal.value ?? copy.noAmount}</span>
          </p>
          <p className="text-sm text-neutral-700">{deal.reason}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className={clsx('size-2 rounded-full', HEALTH_STYLES[deal.health].fill)} />
              {deal.health}
            </span>
            <span>
              {copy.closeDate}: {deal.closeDate}
            </span>
          </p>
        </li>
      ))}
    </ul>
  )
}
