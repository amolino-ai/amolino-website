import { DATA_SOURCES, DataSource, type SourceProperties } from '@/lib/demo-data/core-properties'
import { formatCurrency, formatDate } from '@/lib/demo-data/format'
import { ChevronRightIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import type { Ref } from 'react'
import { PAGE_LABELS } from '../opportunity-page/labels'
import { DetailsSection, Properties } from '../opportunity-page/parts'
import { CORE_PROPERTIES_LABELS as LABELS } from './labels'

/**
 * The Core properties section of an opportunity page (CorePropertiesContent and CorePropertiesBlock): the Amolino
 * and CRM tabs, then Value, Est. close date, Stage and Forecast category for the chosen tab. Used by the Core
 * properties widget, where the tabs and the close date are buttons, and by the opportunity page wireframe, where
 * they're only drawn (the whole piece is one link there, and links can't hold buttons).
 *
 * Text sizes sit on a span inside each button: a global, unlayered `button { font: inherit }` rule on the site
 * beats Tailwind's text-* utilities on buttons.
 */

interface CorePropertiesDisplayProps {
  activeSource: DataSource
  properties: SourceProperties
  /** The CRM tab's label, e.g. HubSpot. */
  crmLabel: string
  /** Makes the tabs buttons. */
  onSelectSource?: (source: DataSource) => void
  /** Makes the close date a button that opens its history. */
  onOpenCloseDate?: () => void
  closeDateOpen?: boolean
  closeDateRef?: Ref<HTMLButtonElement>
}

export function CorePropertiesDisplay({
  activeSource,
  properties,
  crmLabel,
  onSelectSource,
  onOpenCloseDate,
  closeDateOpen = false,
  closeDateRef,
}: CorePropertiesDisplayProps) {
  const tabLabels = { [DataSource.Amolino]: LABELS.amolinoSource, [DataSource.CRM]: crmLabel }
  const closeDate = formatDate(properties.closeDate, 'mediumDate')

  return (
    <DetailsSection label={PAGE_LABELS.sections.coreProperties}>
      <div
        role={onSelectSource ? 'tablist' : undefined}
        className="grid grid-cols-2 gap-1 rounded-md bg-neutral-100 p-0.5 ring-1 ring-neutral-200"
      >
        {DATA_SOURCES.map((source) => {
          const className = clsx(
            'flex justify-center rounded py-0.5',
            source === activeSource ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600',
          )
          const label = <span className="text-xs font-medium">{tabLabels[source]}</span>
          return onSelectSource ? (
            <button
              key={source}
              type="button"
              role="tab"
              aria-selected={source === activeSource}
              onClick={() => onSelectSource(source)}
              className={clsx(
                className,
                'focus-visible:outline-2 focus-visible:outline-primary-500',
                source !== activeSource && 'hover:text-neutral-900',
              )}
            >
              {label}
            </button>
          ) : (
            <span key={source} className={className}>
              {label}
            </span>
          )
        })}
      </div>
      <Properties
        rows={[
          [LABELS.value, formatCurrency(properties.value)],
          [
            LABELS.estCloseDate,
            onOpenCloseDate ? (
              <button
                key="close-date"
                ref={closeDateRef}
                type="button"
                aria-label={`${LABELS.viewCloseDateHistory}: ${closeDate}`}
                aria-expanded={closeDateOpen}
                onClick={onOpenCloseDate}
                className={clsx(
                  '-mr-1 inline-flex items-center gap-0.5 rounded px-1 text-primary-700 underline decoration-primary-300 underline-offset-2 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-500',
                  closeDateOpen && 'bg-primary-50',
                )}
              >
                <span className="text-sm">{closeDate}</span>
                <ChevronRightIcon aria-hidden="true" className="size-4" />
              </button>
            ) : (
              closeDate
            ),
          ],
          [LABELS.stage, properties.stage],
          [LABELS.forecastCategory, properties.forecastCategory],
        ]}
      />
    </DetailsSection>
  )
}
