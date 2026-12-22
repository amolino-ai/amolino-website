import type { OpportunityHealthCategory } from '@/lib/demo-data/app-types.generated'
import { clsx } from 'clsx'
import { HEALTH_STEPS, HEALTH_STYLES } from './labels'

/** Health/Health.tsx in "full" mode: the level, then a bar with a marker on the current level. */
export function HealthLevel({ category }: { category: OpportunityHealthCategory }) {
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
