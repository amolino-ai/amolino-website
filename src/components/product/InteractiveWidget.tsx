import { Badge } from '@/components/Badge'
import { Card } from '@/components/Card'
import { getInteractiveWidgetCopy } from '@/lib/demo-data/interactive-widget-copy'
import { OpportunityPageView } from '@/lib/demo-data/opportunity-page'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { loadForecastWidget } from './ForecastWidget'
import { loadOpportunityIndicatorsWidget } from './opportunity-indicators/OpportunityIndicatorsWidget'
import { loadOpportunityPageWidget } from './opportunity-page/OpportunityPageWidget'

/**
 * Every interactive product widget goes through this component. Articles write
 * `<InteractiveWidget name="forecast-chart" />`; the name picks an entry from WIDGETS below, and this component
 * draws the shared frame around it: the card, the "Sample data" badge and the widget's hint.
 *
 * To add a widget: build its content in this folder (no card, badge or hint of its own), write a loader that
 * returns a LoadedWidget, and add it to WIDGETS. An unknown name throws, which fails the build, so a typo can't
 * ship as a blank.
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

type WidgetLoader = () => Promise<LoadedWidget>

/** All interactive widgets, by the name articles use. */
const WIDGETS = {
  'forecast-chart': loadForecastWidget,
  'opportunity-indicators': loadOpportunityIndicatorsWidget,
  'opportunity-page': () => loadOpportunityPageWidget(OpportunityPageView.Overview),
  'opportunity-page-details': () => loadOpportunityPageWidget(OpportunityPageView.Details),
  'opportunity-page-feed': () => loadOpportunityPageWidget(OpportunityPageView.Feed),
  'opportunity-page-playbook': () => loadOpportunityPageWidget(OpportunityPageView.Playbook),
} as const satisfies Record<string, WidgetLoader>

export type InteractiveWidgetName = keyof typeof WIDGETS

function isInteractiveWidgetName(name: string): name is InteractiveWidgetName {
  return Object.hasOwn(WIDGETS, name)
}

/** MDX: `<InteractiveWidget name="forecast-chart" />` renders that widget in the shared frame. */
export async function InteractiveWidget({ name }: { name: string }) {
  if (!isInteractiveWidgetName(name)) {
    throw new Error(
      `<InteractiveWidget name="${name}" />: unknown widget. Valid names: ${Object.keys(WIDGETS).join(', ')}`,
    )
  }
  const [widget, copy] = await Promise.all([WIDGETS[name](), getInteractiveWidgetCopy()])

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
