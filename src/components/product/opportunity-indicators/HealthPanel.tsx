import { OpportunityHealthCategory } from '@/lib/demo-data/app-types.generated'
import { formatDate } from '@/lib/demo-data/format'
import { HealthBannerKind, type IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { CalendarDaysIcon, CalendarIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { HealthHistoryChart } from './HealthHistoryChart'
import { APP_LABELS, HEALTH_STEPS, HEALTH_STYLES } from './labels'
import { Reasons } from './Reasons'

/** HealthCloseDate/helpers.tsx: each banner borrows a health level's colours and has its own icon. */
const BANNER_STYLES = {
  [HealthBannerKind.Missed]: { category: OpportunityHealthCategory.critical, icon: ExclamationCircleIcon },
  [HealthBannerKind.LikelyToMiss]: { category: OpportunityHealthCategory.atRisk, icon: CalendarIcon },
  [HealthBannerKind.OnTrack]: { category: OpportunityHealthCategory.progressing, icon: CalendarDaysIcon },
} as const

interface HealthPanelProps {
  opportunity: IndicatorOpportunity
  asOf: string
  copy: OpportunityIndicatorsCopy
}

/** The Health drawer (HealthDrawerContent.tsx), down to Reasons. */
export function HealthPanel({ opportunity, asOf, copy }: HealthPanelProps) {
  return (
    <div>
      <div className="space-y-4 p-4">
        <CloseDateBanner kind={opportunity.banner.kind} closeDate={opportunity.banner.closeDate} />
        <HealthLevel category={opportunity.category} />
        <HealthHistoryChart
          key={opportunity.id}
          history={opportunity.healthHistory}
          healthScore={opportunity.healthScore}
          asOf={asOf}
          copy={copy}
        />
      </div>
      <p className="bg-neutral-50 px-4 py-2 text-xs font-semibold tracking-wide text-neutral-600">
        {APP_LABELS.reasons}
      </p>
      {opportunity.reasons.length === 0 ? (
        <p className="px-4 py-3 text-sm text-neutral-600">{APP_LABELS.noReasons}</p>
      ) : (
        <Reasons key={opportunity.id} reasons={opportunity.reasons} />
      )}
    </div>
  )
}

/** HealthCloseDate.tsx: "Missed close date, November 30." and the like. */
function CloseDateBanner({ kind, closeDate }: { kind: HealthBannerKind; closeDate: string }) {
  const { category, icon: Icon } = BANNER_STYLES[kind]
  const style = HEALTH_STYLES[category]
  return (
    <div
      className={clsx(
        'flex items-center justify-center gap-2 rounded-md border border-neutral-200 px-2 py-1 text-center',
        style.light,
      )}
    >
      <Icon aria-hidden="true" className={clsx('size-4 shrink-0', style.text)} />
      <p className="text-sm text-neutral-600">
        {APP_LABELS.banner[kind]} <span className="text-neutral-900">{formatDate(closeDate, 'monthDay')}</span>.
      </p>
    </div>
  )
}

/** Health/Health.tsx in "full" mode: the level, then a bar with a marker on the current level. */
function HealthLevel({ category }: { category: OpportunityHealthCategory }) {
  const style = HEALTH_STYLES[category]
  const Icon = style.icon
  return (
    <div>
      <p className={clsx('mb-4 flex items-center gap-1 text-base font-semibold', style.text)}>
        <Icon aria-hidden="true" className="size-6" />
        {category}
      </p>
      <div className="relative mb-8 flex h-4 items-center rounded-full border border-neutral-200 bg-neutral-100">
        {HEALTH_STEPS.map((step) => (
          <div key={step} className="relative flex flex-1 items-center justify-center">
            <span aria-hidden="true" className={clsx('size-1 rounded-full', HEALTH_STYLES[step].fill)} />
            {step === category && (
              <span
                aria-hidden="true"
                className={clsx(
                  'absolute inset-x-0.5 top-1/2 h-3 -translate-y-1/2 rounded-3xl opacity-80 shadow-sm',
                  style.fill,
                )}
              >
                <span
                  className={clsx(
                    'absolute top-1/2 left-1/2 size-[18px] -translate-1/2 rounded-full border-4 border-white shadow-sm',
                    style.fill,
                  )}
                />
              </span>
            )}
            <span className="absolute -bottom-6 text-xs whitespace-nowrap text-neutral-600">{step}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
