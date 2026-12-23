import type { HealthReason } from '@/lib/demo-data/app-types.generated'
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/20/solid'
import { BoltIcon, ChevronDoubleDownIcon, ChevronDoubleUpIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useState } from 'react'
import { APP_LABELS } from './labels'

/** Reasons.tsx in "full" mode shows this many reasons, then "Show +N more". */
const COLLAPSED_REASONS_COUNT = 4
/** HealthReason.type: "+" helps the deal, "-" hurts it. */
const NEGATIVE_REASON = '-'

/** The Health drawer's REASONS header and its reasons, or "No reasons available" when there are none. */
export function ReasonsSection({ reasons }: { reasons: HealthReason[] }) {
  return (
    <>
      <p className="bg-neutral-50 px-4 py-2 text-xs font-semibold tracking-wide text-neutral-600">
        {APP_LABELS.reasons}
      </p>
      {reasons.length === 0 ? (
        <p className="px-4 py-3 text-sm text-neutral-600">{APP_LABELS.noReasons}</p>
      ) : (
        <Reasons reasons={reasons} />
      )}
    </>
  )
}

/**
 * The Health drawer's reasons (Reasons/Reasons.tsx and ReasonItem.tsx), without the app's ⚡ button and its
 * Suggested actions popup: the help center doesn't cover suggested actions.
 */
function Reasons({ reasons }: { reasons: HealthReason[] }) {
  const [showAll, setShowAll] = useState(false)

  const hiddenCount = Math.max(0, reasons.length - COLLAPSED_REASONS_COUNT)
  const visible = showAll ? reasons : reasons.slice(0, COLLAPSED_REASONS_COUNT)

  return (
    <>
      <ul className="divide-y divide-neutral-200 px-4">
        {visible.map((reason, index) => (
          <ReasonItem key={`${reason.description}-${index}`} reason={reason} />
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          className="mx-4 mb-3 flex items-center gap-1 rounded text-primary-700 hover:text-primary-800 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          <span className="text-sm font-medium">
            {showAll ? APP_LABELS.showLess : APP_LABELS.showMore(hiddenCount)}
          </span>
          {showAll ? (
            <ChevronUpIcon aria-hidden="true" className="size-4" />
          ) : (
            <ChevronDownIcon aria-hidden="true" className="size-4" />
          )}
        </button>
      )}
    </>
  )
}

function ReasonItem({ reason }: { reason: HealthReason }) {
  const isNegative = reason.type === NEGATIVE_REASON
  const Icon = isNegative ? ChevronDoubleDownIcon : ChevronDoubleUpIcon
  return (
    <li className="flex items-start gap-2 py-3">
      <Icon
        aria-hidden="true"
        className={clsx('mt-0.5 size-4 shrink-0', isNegative ? 'text-error-500' : 'text-success-600')}
      />
      <p className="flex-1 text-sm text-neutral-900">{reason.description}</p>
    </li>
  )
}

/**
 * Every reason that hurts the deal, with its suggested actions showing: the content of the app's Suggested actions
 * popup, for all of them at once. `emptyText` shows when no reason has suggested actions.
 */
export function SuggestedActionsList({ reasons, emptyText }: { reasons: HealthReason[]; emptyText: string }) {
  const withActions = reasons.filter((reason) => reason.type === NEGATIVE_REASON && reason.action)
  return (
    <>
      <div className="flex items-center gap-2 border-b border-neutral-200 p-4">
        <BoltIcon aria-hidden="true" className="size-5 text-neutral-600" />
        <p className="text-base font-medium text-neutral-900">{APP_LABELS.suggestedActions}</p>
      </div>
      {withActions.length === 0 ? (
        <p className="p-4 text-sm text-neutral-600">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-neutral-200 px-4">
          {withActions.map((reason, index) => (
            <li key={`${reason.description}-${index}`} className="pb-3">
              <ul>
                <ReasonItem reason={reason} />
              </ul>
              <p className="pl-6 text-sm text-neutral-600">{reason.action}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
