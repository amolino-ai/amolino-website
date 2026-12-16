import { getAvatarStack, type IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, EllipsisVerticalIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { useId, useState, type ReactNode, type Ref } from 'react'
import { APP_LABELS, HEALTH_STYLES, INDICATOR_ORDER, IndicatorKey } from './labels'
import { OrgAvatar } from './OrgAvatar'

/** Row gradients from IndicatorsContent.tsx insightItems (the Health row takes its level's colour). */
const ROW_GRADIENTS: Record<Exclude<IndicatorKey, IndicatorKey.Health>, string> = {
  [IndicatorKey.Blockers]: 'from-error-50',
  [IndicatorKey.Competitors]: 'from-secondary-50/50',
  [IndicatorKey.Activity]: 'from-primary-50',
}

const PERCENT = 100

interface IndicatorRowsProps {
  opportunity: IndicatorOpportunity
  openPanel: IndicatorKey | null
  onOpen: (key: IndicatorKey) => void
  /** Lets the parent move focus back to a row when its details close. */
  rowRef: (key: IndicatorKey) => Ref<HTMLButtonElement>
  copy: OpportunityIndicatorsCopy
}

/**
 * The "Indicators" section: its header and the four rows (IndicatorsContent.tsx + OpportunityInsightItem.tsx).
 * The header collapses the section, as the app's accordion does (Details/SortableSection). The app's drag handle,
 * which moves the section within the Details column, is drawn but does nothing here.
 */
export function IndicatorRows({ opportunity, openPanel, onOpen, rowRef, copy }: IndicatorRowsProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const listId = useId()
  const healthStyle = HEALTH_STYLES[opportunity.category]
  const HealthIcon = healthStyle.icon
  const avatars = getAvatarStack(opportunity.competitors)

  const rows: Record<IndicatorKey, { content: ReactNode; gradient: string; disabled: boolean }> = {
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
      content: <ActivityBars values={opportunity.pastActivity} label={copy.activityBarsLabel} />,
      gradient: ROW_GRADIENTS[IndicatorKey.Activity],
      disabled: false,
    },
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={listId}
          onClick={() => setIsExpanded((current) => !current)}
          className="flex flex-1 items-center gap-2 rounded text-neutral-600 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          <span className="text-xs font-semibold tracking-wide uppercase">{APP_LABELS.sectionTitle}</span>
          {isExpanded ? (
            <ChevronUpIcon aria-hidden="true" className="size-4" />
          ) : (
            <ChevronDownIcon aria-hidden="true" className="size-4" />
          )}
          <span aria-hidden="true" className="h-px flex-1 bg-neutral-200" />
        </button>
        <EllipsisVerticalIcon aria-hidden="true" className="size-4 text-neutral-400" />
      </div>
      <ul id={listId} hidden={!isExpanded} className="mt-3 flex flex-col gap-3">
        {INDICATOR_ORDER.map((key) => {
          const row = rows[key]
          const label = APP_LABELS.indicators[key]
          const isOpen = openPanel === key
          return (
            <li
              key={key}
              className={clsx(
                'overflow-hidden rounded-lg bg-linear-231 to-white to-60% shadow-xs ring-1',
                row.gradient,
                isOpen ? 'ring-2 ring-primary-300' : 'ring-neutral-950/5',
              )}
            >
              <button
                ref={rowRef(key)}
                type="button"
                onClick={() => onOpen(key)}
                disabled={row.disabled}
                aria-label={APP_LABELS.openDetails(label)}
                aria-pressed={isOpen}
                className="flex w-full items-center gap-2 py-2 pr-2.5 pl-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500 enabled:cursor-pointer disabled:cursor-default"
              >
                <span className="flex-1 text-sm font-medium text-neutral-600">{label}</span>
                <span className="flex min-w-0 items-center">{row.content}</span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    'flex size-6 shrink-0 items-center justify-center',
                    row.disabled ? 'text-neutral-300' : 'text-neutral-600',
                  )}
                >
                  <ChevronRightIcon className="size-4" />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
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
