import type { IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { ChevronDownIcon, ChevronRightIcon, ChevronUpIcon, EllipsisVerticalIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { useId, useState, type Ref } from 'react'
import { getIndicatorRowDisplays, INDICATOR_ROW_CLASS, INDICATOR_ROW_TARGET_CLASS } from './indicator-row-display'
import { APP_LABELS, INDICATOR_ORDER, IndicatorKey } from './labels'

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
  const rows = getIndicatorRowDisplays(opportunity, copy.activityBarsLabel)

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
                INDICATOR_ROW_CLASS,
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
                className={clsx(INDICATOR_ROW_TARGET_CLASS, 'enabled:cursor-pointer disabled:cursor-default')}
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
