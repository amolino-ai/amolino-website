'use client'

import { Button } from '@/components/Button'
import { COMPLETED_STAGE_LABELS, STAGE_LABELS } from '@/lib/demo-data/app-types.generated'
import { BUILD_SECONDS, BUILD_STAGES, getBuildProgress, type Strategy } from '@/lib/demo-data/strategies'
import type { StrategiesCopy } from '@/lib/demo-data/strategies-copy'
import { CheckCircleIcon } from '@heroicons/react/20/solid'
import { ArrowPathIcon, ClockIcon, LightBulbIcon } from '@heroicons/react/24/outline'
import { useEffect, useRef, useState } from 'react'
import { APP_LABELS, formatTimeLeft } from './labels'
import { CategoryBadge } from './parts'

/** How many of the app's seconds go by in one real second, so readers don't wait the two to three minutes. */
const SPEED = 20
const TICK_MS = 100
const APP_SECONDS_PER_TICK = (SPEED * TICK_MS) / 1000

interface BuildStrategiesProps {
  /** The strategy that's ready first. */
  firstStrategy: Strategy
  copy: StrategiesCopy['build']
}

/**
 * Building an opportunity's first strategies, sped up: the empty Strategies tab, the progress the app shows, and the
 * first strategy. Mirrors StrategiesTab/states in the app, with its stages, their text and how long each takes.
 */
export function BuildStrategies({ firstStrategy, copy }: BuildStrategiesProps) {
  /** The app's seconds since the build started, or null before it starts. */
  const [elapsed, setElapsed] = useState<number | null>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const isBuilding = elapsed !== null && elapsed < BUILD_SECONDS

  useEffect(() => {
    if (!isBuilding) return
    const timer = setInterval(() => setElapsed((seconds) => (seconds ?? 0) + APP_SECONDS_PER_TICK), TICK_MS)
    return () => clearInterval(timer)
  }, [isBuilding])

  // Starting hides the button that was clicked, so focus moves to what replaces it.
  const start = () => {
    setElapsed(0)
    requestAnimationFrame(() => statusRef.current?.focus())
  }

  if (elapsed === null) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
        <LightBulbIcon aria-hidden="true" className="size-6 text-neutral-600" />
        <p className="text-base font-medium text-neutral-900">{APP_LABELS.noStrategies}</p>
        <p className="max-w-sm text-sm text-neutral-600">{APP_LABELS.noStrategiesDescription}</p>
        <Button onClick={start}>{APP_LABELS.buildStrategies}</Button>
      </div>
    )
  }

  const progress = getBuildProgress(elapsed)
  return (
    <div ref={statusRef} tabIndex={-1} className="flex min-h-80 flex-col justify-center px-4 py-6 outline-none">
      {progress.isReady ? (
        <div role="status" className="mx-auto flex w-full max-w-md flex-col items-center gap-3 text-center">
          <CheckCircleIcon aria-hidden="true" className="size-8 text-success-600" />
          <p className="text-base font-medium text-neutral-900">{copy.readyTitle}</p>
          <div className="flex w-full flex-col items-start gap-1.5 rounded-lg p-3 text-left ring-1 ring-neutral-200">
            <CategoryBadge category={firstStrategy.category} />
            <p className="text-sm text-neutral-900">{firstStrategy.title}</p>
          </div>
          <p className="text-sm text-neutral-600">{copy.readyDescription}</p>
          <Button variant="outline" onClick={() => setElapsed(null)}>
            {copy.restart}
          </Button>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
          <p className="text-sm text-neutral-600">{APP_LABELS.canClose}</p>
          <div>
            <div
              role="progressbar"
              aria-label={copy.progressLabel}
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-neutral-100"
            >
              <div className="h-full rounded-full bg-primary-500" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-neutral-600">
              <ClockIcon aria-hidden="true" className="size-4" />
              {formatTimeLeft(progress.secondsLeft)}
            </p>
          </div>
          {/* Newest on top, as in the app. */}
          <ul className="flex flex-col gap-2 text-sm">
            {BUILD_STAGES.slice(0, progress.stageIndex + 1)
              .map((stage, index) => {
                const isDone = index < progress.stageIndex
                return (
                  <li key={stage} className="flex items-center justify-between gap-3">
                    <span className={isDone ? 'text-neutral-600' : 'font-medium text-neutral-900'}>
                      {isDone ? COMPLETED_STAGE_LABELS[stage] : STAGE_LABELS[stage]}
                    </span>
                    {isDone ? (
                      <CheckCircleIcon aria-hidden="true" className="size-4 shrink-0 text-success-600" />
                    ) : (
                      <ArrowPathIcon
                        aria-hidden="true"
                        className="size-4 shrink-0 animate-spin text-neutral-500 motion-reduce:animate-none"
                      />
                    )}
                  </li>
                )
              })
              .reverse()}
          </ul>
        </div>
      )}
    </div>
  )
}
