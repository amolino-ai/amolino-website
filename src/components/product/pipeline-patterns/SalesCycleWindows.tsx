'use client'

import { fillTemplate } from '@/lib/demo-data/fill-template'
import { getSalesCycleWindows, MIN_SALES_CYCLE_DAYS } from '@/lib/demo-data/pipeline-patterns'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { useId, useState } from 'react'

/** A slider for the average sales cycle, showing how the patterns' time limits follow it. Website-only. */

const MAX_SALES_CYCLE_DAYS = 180
const PERCENT = 100

interface SalesCycleWindowsProps {
  /** The sales cycle the slider starts at. */
  initialDays: number
  copy: PipelinePatternsCopy['salesCycle']
}

export function SalesCycleWindows({ initialDays, copy }: SalesCycleWindowsProps) {
  const [cycleDays, setCycleDays] = useState(initialDays)
  const sliderId = useId()
  const windows = getSalesCycleWindows(cycleDays)
  // Limits are at most half the sales cycle, so half the slider's top value fills the bar.
  const longestLimit = getSalesCycleWindows(MAX_SALES_CYCLE_DAYS).zombieDays
  const limits = [
    { ...copy.limits.recentActivity, days: Math.round(windows.recentActivityDays) },
    { ...copy.limits.zombie, days: Math.round(windows.zombieDays) },
    { ...copy.limits.nextStep, days: windows.nextStepRangeDays },
  ]

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={sliderId} className="text-sm font-medium text-neutral-900">
          {copy.sliderLabel}
        </label>
        <output htmlFor={sliderId} className="text-lg font-medium text-neutral-900">
          {fillTemplate(copy.days, { days: cycleDays })}
        </output>
      </div>
      <input
        id={sliderId}
        type="range"
        min={MIN_SALES_CYCLE_DAYS}
        max={MAX_SALES_CYCLE_DAYS}
        value={cycleDays}
        aria-valuetext={fillTemplate(copy.days, { days: cycleDays })}
        onChange={(event) => setCycleDays(Number(event.target.value))}
        className="mt-2 w-full cursor-pointer accent-primary-600"
      />
      <ul className="mt-4 flex flex-col gap-4">
        {limits.map((limit) => (
          <li key={limit.title}>
            <p className="flex items-baseline justify-between gap-3 text-sm font-medium text-neutral-900">
              <span>{limit.title}</span>
              <span className="shrink-0">{fillTemplate(copy.days, { days: limit.days })}</span>
            </p>
            <div aria-hidden="true" className="mt-1.5 h-2 rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-primary-500"
                style={{ width: `${(limit.days / longestLimit) * PERCENT}%` }}
              />
            </div>
            <p className="mt-1.5 text-sm text-neutral-600">{fillTemplate(limit.text, { days: limit.days })}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
