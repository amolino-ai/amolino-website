import { OpportunityHealthCategory } from '@/lib/demo-data/app-types.generated'
import { formatDate } from '@/lib/demo-data/format'
import { HealthBannerKind } from '@/lib/demo-data/opportunity-indicators'
import { CalendarDaysIcon, CalendarIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { APP_LABELS, HEALTH_STYLES } from './labels'

/** HealthCloseDate/helpers.tsx: each banner borrows a health level's colours and has its own icon. */
const BANNER_STYLES = {
  [HealthBannerKind.Missed]: { category: OpportunityHealthCategory.critical, icon: ExclamationCircleIcon },
  [HealthBannerKind.LikelyToMiss]: { category: OpportunityHealthCategory.atRisk, icon: CalendarIcon },
  [HealthBannerKind.OnTrack]: { category: OpportunityHealthCategory.progressing, icon: CalendarDaysIcon },
} as const

/** HealthCloseDate.tsx: "Missed close date, November 30." and the like, at the top of the Health panel. */
export function CloseDateBanner({ kind, closeDate }: { kind: HealthBannerKind; closeDate: string }) {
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
