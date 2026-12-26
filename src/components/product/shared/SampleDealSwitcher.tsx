'use client'

import { clsx } from 'clsx'
import { useId } from 'react'

/**
 * The row of buttons above a widget that switches between sample deals, so readers can compare how the same part
 * of Amolino looks for different deals. Website-only: the app shows one deal at a time. The strategies widgets use it
 * to switch between two parts of one deal.
 *
 * Text sizes sit on a span inside each button: a global, unlayered `button { font: inherit }` rule on the site
 * beats Tailwind's text-* utilities on buttons.
 */
export interface SampleDealOption {
  id: string
  label: string
}

interface SampleDealSwitcherProps {
  label: string
  options: readonly SampleDealOption[]
  selectedId: string
  onSelect: (id: string) => void
}

export function SampleDealSwitcher({ label, options, selectedId, onSelect }: SampleDealSwitcherProps) {
  const labelId = useId()
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p id={labelId} className="text-xs font-medium text-neutral-600">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === selectedId}
            onClick={() => onSelect(option.id)}
            className={clsx(
              'rounded-full px-3 py-1 ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
              option.id === selectedId
                ? 'bg-primary-50 text-primary-700 ring-primary-300'
                : 'bg-white text-neutral-600 ring-neutral-200 hover:bg-neutral-50',
            )}
          >
            <span className="text-xs font-medium">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
