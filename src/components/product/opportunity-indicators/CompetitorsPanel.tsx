import type { Competitor } from '@/lib/demo-data/app-types.generated'
import { APP_LABELS } from './labels'
import { OrgAvatar } from './OrgAvatar'

/** The Competitors drawer (CompetitorsDrawerContent.tsx): each competitor's product and the features mentioned. */
export function CompetitorsPanel({ competitors }: { competitors: Competitor[] }) {
  return (
    <ul className="px-6 pt-2 pb-4">
      {competitors.map((competitor, index) => {
        const name = competitor.company_name ?? competitor.product_name ?? APP_LABELS.competitorFallback
        return (
          <li key={`${name}-${index}`} className="border-b border-neutral-200 py-4 first:pt-2 last:border-b-0">
            <div className="mb-2 flex items-center gap-2">
              <OrgAvatar name={name} size="md" />
              <p className="text-base font-semibold text-neutral-900">{name}</p>
            </div>
            <dl className="space-y-1">
              <div className="flex items-baseline gap-2">
                <dt className="min-w-[70px] text-xs font-semibold text-neutral-600">{APP_LABELS.product}</dt>
                <dd className="text-sm text-neutral-600">{competitor.product_name || APP_LABELS.emptyValue}</dd>
              </div>
              <div className="flex items-baseline gap-2">
                <dt className="min-w-[70px] text-xs font-semibold text-neutral-600">{APP_LABELS.features}</dt>
                <dd className="text-sm text-neutral-600">
                  {competitor.features?.length ? competitor.features.join('; ') : APP_LABELS.emptyValue}
                </dd>
              </div>
            </dl>
          </li>
        )
      })}
    </ul>
  )
}
