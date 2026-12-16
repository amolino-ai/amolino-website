'use client'

import type { IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { ChevronLeftIcon, XMarkIcon } from '@heroicons/react/20/solid'
import { HeartIcon, NoSymbolIcon, ShieldExclamationIcon, SignalIcon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useId, useRef, useState, type ComponentType, type RefObject, type SVGProps } from 'react'
import { ActivityPanel } from './ActivityPanel'
import { BlockersPanel } from './BlockersPanel'
import { CompetitorsPanel } from './CompetitorsPanel'
import { HealthPanel } from './HealthPanel'
import { IndicatorRows } from './IndicatorRows'
import { APP_LABELS, IndicatorKey } from './labels'

/**
 * Interactive copy of the Indicators section on the app's opportunity page, with the drawers each row opens.
 * Mirrors app/web/components/pages/OpportunityDetailsPage/CompassTab/Details/IndicatorsContent.
 *
 * The app opens each indicator in a drawer over the page. Here the details open inside the card: next to the rows
 * when the card is wide enough, or in their place (with a breadcrumb back, like the app's phone drawer) when not.
 * The switcher above is website-only, so readers can compare a healthy deal, a critical one and a missed one.
 *
 * Text sizes and weights sit on a span inside each button, not on the button: a global, unlayered
 * `button { font: inherit }` rule on the site beats Tailwind's text-* and font-* utilities on buttons.
 */

/** Drawer title icons: IndicatorsContent.tsx drawerItems and CompassTab.tsx (Activity). */
const PANEL_ICONS: Record<IndicatorKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  [IndicatorKey.Health]: HeartIcon,
  [IndicatorKey.Blockers]: NoSymbolIcon,
  [IndicatorKey.Competitors]: ShieldExclamationIcon,
  [IndicatorKey.Activity]: SignalIcon,
}

interface OpportunityIndicatorsProps {
  /** The switcher's opportunities, in the order of copy.opportunities. */
  opportunities: IndicatorOpportunity[]
  /** The sample's "today". */
  asOf: string
  copy: OpportunityIndicatorsCopy
}

export function OpportunityIndicators({ opportunities, asOf, copy }: OpportunityIndicatorsProps) {
  const [selectedId, setSelectedId] = useState(opportunities[0]!.id)
  const [openPanel, setOpenPanel] = useState<IndicatorKey | null>(null)
  const switcherLabelId = useId()
  const panelTitleId = useId()

  const titleRef = useRef<HTMLHeadingElement>(null)
  const rowRefs = useRef<Partial<Record<IndicatorKey, HTMLButtonElement | null>>>({})

  const opportunity = opportunities.find((o) => o.id === selectedId) ?? opportunities[0]!

  // On narrow cards the details replace the rows, so move focus with them instead of losing it.
  const openDetails = (key: IndicatorKey) => {
    setOpenPanel(key)
    requestAnimationFrame(() => titleRef.current?.focus())
  }
  const closePanel = () => {
    const closing = openPanel
    setOpenPanel(null)
    if (closing) requestAnimationFrame(() => rowRefs.current[closing]?.focus())
  }

  return (
    <div className="@container">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p id={switcherLabelId} className="text-xs font-medium text-neutral-600">
          {copy.switcherLabel}
        </p>
        <div role="group" aria-labelledby={switcherLabelId} className="flex flex-wrap gap-1.5">
          {copy.opportunities.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === selectedId}
              onClick={() => setSelectedId(option.id)}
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
      <p className="mt-3 text-sm font-semibold text-neutral-900">{opportunity.displayName}</p>

      <div className="mt-3 grid grid-cols-1 gap-4 @2xl:grid-cols-[16rem_minmax(0,1fr)]">
        <div className={clsx(openPanel && 'hidden @2xl:block')}>
          <IndicatorRows
            opportunity={opportunity}
            openPanel={openPanel}
            onOpen={openDetails}
            rowRef={(key) => (node) => {
              rowRefs.current[key] = node
            }}
            copy={copy}
          />
        </div>

        <section
          aria-labelledby={openPanel ? panelTitleId : undefined}
          className={clsx(
            'relative min-w-0 overflow-hidden rounded-xl bg-white ring-1 ring-neutral-950/5',
            !openPanel && 'hidden @2xl:flex @2xl:items-center @2xl:justify-center @2xl:bg-neutral-50',
          )}
        >
          {openPanel ? (
            <>
              <nav className="flex items-center gap-1 border-b border-neutral-100 px-4 py-2 text-xs @2xl:hidden">
                <button
                  type="button"
                  onClick={closePanel}
                  className="flex min-w-0 items-center gap-1 text-neutral-600 hover:text-neutral-900"
                >
                  <ChevronLeftIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{opportunity.displayName}</span>
                </button>
                <span aria-hidden="true" className="text-neutral-400">
                  /
                </span>
                <span className="shrink-0 font-medium text-neutral-900">{APP_LABELS.indicators[openPanel]}</span>
              </nav>
              <PanelHeader
                indicator={openPanel}
                titleId={panelTitleId}
                titleRef={titleRef}
                closeLabel={copy.closePanel}
                onClose={closePanel}
              />
              {openPanel === IndicatorKey.Health && <HealthPanel opportunity={opportunity} asOf={asOf} copy={copy} />}
              {openPanel === IndicatorKey.Blockers && <BlockersPanel blockers={opportunity.blockers} />}
              {openPanel === IndicatorKey.Competitors && <CompetitorsPanel competitors={opportunity.competitors} />}
              {openPanel === IndicatorKey.Activity && <ActivityPanel opportunity={opportunity} copy={copy} />}
            </>
          ) : (
            <p className="px-6 py-10 text-center text-sm text-neutral-600">{copy.emptyPanel}</p>
          )}
        </section>
      </div>
    </div>
  )
}

interface PanelHeaderProps {
  indicator: IndicatorKey
  titleId: string
  titleRef: RefObject<HTMLHeadingElement | null>
  closeLabel: string
  onClose: () => void
}

/** The drawer's title bar (DrawerTitle): icon, title and a close button. */
function PanelHeader({ indicator, titleId, titleRef, closeLabel, onClose }: PanelHeaderProps) {
  const Icon = PANEL_ICONS[indicator]
  return (
    <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
      <Icon aria-hidden="true" className="size-5 text-neutral-600" />
      <h3
        id={titleId}
        ref={titleRef}
        tabIndex={-1}
        className="flex-1 text-lg font-medium text-neutral-900 outline-none"
      >
        {APP_LABELS.indicators[indicator]}
      </h3>
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="rounded-md p-1 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        <XMarkIcon aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
