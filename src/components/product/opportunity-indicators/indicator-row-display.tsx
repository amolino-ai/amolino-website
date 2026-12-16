import { getAvatarStack, type IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { HEALTH_STYLES, IndicatorKey } from './labels'
import { OrgAvatar } from './OrgAvatar'

/**
 * What each Indicators row shows on its right (IndicatorsContent.tsx + OpportunityInsightItem.tsx). Shared by the
 * Indicators widget, where rows open details, and the opportunity page wireframe, where rows are links.
 */

/** Row gradients from IndicatorsContent.tsx insightItems (the Health row takes its level's colour). */
const ROW_GRADIENTS: Record<Exclude<IndicatorKey, IndicatorKey.Health>, string> = {
  [IndicatorKey.Blockers]: 'from-error-50',
  [IndicatorKey.Competitors]: 'from-secondary-50/50',
  [IndicatorKey.Activity]: 'from-primary-50',
}

const PERCENT = 100

/** A row's card, without the ring colour (which shows whether its details are open). */
export const INDICATOR_ROW_CLASS = 'overflow-hidden rounded-lg bg-linear-231 to-white to-60% shadow-xs ring-1'

/** The clickable area inside a row: label, value and chevron. */
export const INDICATOR_ROW_TARGET_CLASS =
  'flex w-full items-center gap-2 py-2 pr-2.5 pl-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500'

export interface IndicatorRowDisplay {
  content: ReactNode
  gradient: string
  /** The app disables a row with nothing to show (no blockers, no competitors). */
  disabled: boolean
}

export function getIndicatorRowDisplays(
  opportunity: IndicatorOpportunity,
  activityBarsLabel: string,
): Record<IndicatorKey, IndicatorRowDisplay> {
  const healthStyle = HEALTH_STYLES[opportunity.category]
  const HealthIcon = healthStyle.icon
  const avatars = getAvatarStack(opportunity.competitors)

  return {
    [IndicatorKey.Health]: {
      content: (
        <span className={clsx('flex items-center gap-1 text-sm font-semibold', healthStyle.text)}>
          <HealthIcon aria-hidden="true" className="size-4" />
          {opportunity.category}
        </span>
      ),
      gradient: healthStyle.gradientFrom,
      disabled: false,
    },
    [IndicatorKey.Blockers]: {
      content: <span className="text-sm font-semibold text-neutral-900">{opportunity.blockers.length}</span>,
      gradient: ROW_GRADIENTS[IndicatorKey.Blockers],
      disabled: opportunity.blockers.length === 0,
    },
    [IndicatorKey.Competitors]: {
      content: (
        <span className="flex items-center gap-2">
          <span className="flex -space-x-1.5" aria-hidden="true">
            {avatars.names.map((name) => (
              <OrgAvatar key={name} name={name} size="sm" />
            ))}
            {avatars.overflow > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-neutral-300 text-[9px] font-semibold text-neutral-700 ring-2 ring-white">
                +{avatars.overflow}
              </span>
            )}
          </span>
          <span className="text-sm font-semibold text-neutral-900">{opportunity.competitors.length}</span>
        </span>
      ),
      gradient: ROW_GRADIENTS[IndicatorKey.Competitors],
      disabled: opportunity.competitors.length === 0,
    },
    [IndicatorKey.Activity]: {
      content: <ActivityBars values={opportunity.pastActivity} label={activityBarsLabel} />,
      gradient: ROW_GRADIENTS[IndicatorKey.Activity],
      disabled: false,
    },
  }
}

/**
 * The Activity row's 30 bars (ActivityChart/ActivityChartView.tsx). Days with no activity are drawn full height
 * in pale grey and active days in blue, scaled to the busiest day, as the app does.
 */
function ActivityBars({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values)
  return (
    <span role="img" aria-label={label} className="flex h-5 w-[149px] items-end justify-between">
      {values.map((value, index) => (
        <span
          key={index}
          className={clsx('w-1 rounded-t-sm', value === 0 ? 'h-full bg-neutral-200/50' : 'bg-primary-200')}
          style={value === 0 ? undefined : { height: `${(value / max) * PERCENT}%` }}
        />
      ))}
    </span>
  )
}
