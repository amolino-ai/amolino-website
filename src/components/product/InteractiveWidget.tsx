import { Badge } from '@/components/Badge'
import { Card } from '@/components/Card'
import { getInteractiveWidgetCopy } from '@/lib/demo-data/interactive-widget-copy'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { loadForecastWidget } from './ForecastWidget'
import { CORE_PROPERTIES_WIDGET } from './core-properties/CorePropertiesWidget'
import { EXPLAINER_WIDGETS } from './explainer/ExplainerWidget'
import { OPPORTUNITY_INDICATORS_WIDGET } from './opportunity-indicators/OpportunityIndicatorsWidget'
import { loadOpportunityPageWidget, OPPORTUNITY_PAGE_PIECE_WIDGETS } from './opportunity-page/OpportunityPageWidget'

/**
 * Every interactive product widget goes through this component. Articles write
 * `<InteractiveWidget name="forecast-chart" />`; the name picks an entry from WIDGETS below, and this component
 * draws the shared frame around it: the card, the "Sample data" badge and the widget's hint.
 *
 * Some widgets can start in a given state, so one widget can show the right thing wherever an article uses it:
 * `<InteractiveWidget name="opportunity-indicators" open="health" />` starts with the Health details open. A widget
 * lists the `open` values it accepts in its WIDGETS entry.
 *
 * To add a widget: build its content in this folder (no card, badge or hint of its own), write a loader that
 * returns a LoadedWidget, and add it to WIDGETS. An unknown name or `open` value throws, which fails the build, so a
 * typo can't ship as a blank.
 */

/** Breakpoints the hint can start showing at, for widgets that show their own hint on smaller screens. */
type HintBreakpoint = 'sm'

const HINT_VISIBILITY: Record<HintBreakpoint, string> = {
  sm: 'hidden sm:block',
}

/** What a widget's loader returns: its content and the text for the frame. */
export interface LoadedWidget {
  /** The widget itself, drawn inside the card. */
  content: ReactNode
  /** One line under the widget telling readers how to use it. */
  hint?: string
  /** Show the hint only from this breakpoint up. Leave out to show it at every width. */
  hintFrom?: HintBreakpoint
}

/** A widget's entry in WIDGETS. */
export interface WidgetEntry {
  /** Builds the widget. `open` is one of openValues, already checked. */
  load: (open?: string) => Promise<LoadedWidget>
  /** The `open` values the widget accepts, if it can start in a given state. */
  openValues?: readonly string[]
}

/** All interactive widgets, by the name articles use. */
const WIDGETS = {
  'core-properties': CORE_PROPERTIES_WIDGET,
  'forecast-chart': { load: loadForecastWidget },
  'opportunity-indicators': OPPORTUNITY_INDICATORS_WIDGET,
  'opportunity-page': { load: loadOpportunityPageWidget },
  ...OPPORTUNITY_PAGE_PIECE_WIDGETS,
  ...EXPLAINER_WIDGETS,
} as const satisfies Record<string, WidgetEntry>

export type InteractiveWidgetName = keyof typeof WIDGETS

function isInteractiveWidgetName(name: string): name is InteractiveWidgetName {
  return Object.hasOwn(WIDGETS, name)
}

/**
 * MDX: `<InteractiveWidget name="forecast-chart" />` renders that widget in the shared frame. `open` starts the
 * widget in a given state, for widgets that accept one.
 */
export async function InteractiveWidget({ name, open }: { name: string; open?: string }) {
  if (!isInteractiveWidgetName(name)) {
    throw new Error(
      `<InteractiveWidget name="${name}" />: unknown widget. Valid names: ${Object.keys(WIDGETS).join(', ')}`,
    )
  }
  const entry: WidgetEntry = WIDGETS[name]
  if (open !== undefined && !entry.openValues?.includes(open)) {
    throw new Error(
      `<InteractiveWidget name="${name}" open="${open}" />: ` +
        (entry.openValues ? `valid open values: ${entry.openValues.join(', ')}` : 'this widget has no open option'),
    )
  }
  const [widget, copy] = await Promise.all([entry.load(open), getInteractiveWidgetCopy()])

  return (
    <div data-interactive-widget={name} className="not-prose my-8">
      <Card padding="sm">
        {widget.content}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-neutral-100 pt-3">
          <Badge variant="subtle" text={copy.sampleDataLabel} />
          {widget.hint && (
            <p className={clsx('text-xs text-neutral-600', widget.hintFrom && HINT_VISIBILITY[widget.hintFrom])}>
              {widget.hint}
            </p>
          )}
        </div>
      </Card>
    </div>
  )
}
