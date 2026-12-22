import { Badge } from '@/components/Badge'
import { Card } from '@/components/Card'
import { getInteractiveWidgetCopy } from '@/lib/demo-data/interactive-widget-copy'
import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { CORE_PROPERTIES_WIDGET } from './core-properties/CorePropertiesWidget'
import { CLOSE_DATE_EVIDENCE_WIDGET } from './explainer/ExplainerWidget'
import { FORECAST_CHART_WIDGET } from './ForecastWidget'
import {
  HEALTH_ACTIONS_WIDGET,
  HEALTH_BANNER_WIDGET,
  HEALTH_HISTORY_WIDGET,
  HEALTH_LEVEL_WIDGET,
  HEALTH_REASONS_WIDGET,
  HEALTH_WIDGET,
  INDICATORS_ACTIVITY_WIDGET,
  INDICATORS_BLOCKERS_WIDGET,
  INDICATORS_COMPETITORS_WIDGET,
  OPPORTUNITY_INDICATORS_WIDGET,
} from './opportunity-indicators/OpportunityIndicatorsWidget'
import {
  OPPORTUNITY_PAGE_ACTION_PLAN_WIDGET,
  OPPORTUNITY_PAGE_ACTIVITY_DETAILS_WIDGET,
  OPPORTUNITY_PAGE_CHANNEL_PARTNERS_WIDGET,
  OPPORTUNITY_PAGE_CLOSING_STRATEGIES_WIDGET,
  OPPORTUNITY_PAGE_COMPASS_TAB_WIDGET,
  OPPORTUNITY_PAGE_CORE_PROPERTIES_WIDGET,
  OPPORTUNITY_PAGE_HEADER_WIDGET,
  OPPORTUNITY_PAGE_HEALTH_WIDGET,
  OPPORTUNITY_PAGE_INDICATORS_WIDGET,
  OPPORTUNITY_PAGE_MEDDPICC_WIDGET,
  OPPORTUNITY_PAGE_MEETINGS_WIDGET,
  OPPORTUNITY_PAGE_META_WIDGET,
  OPPORTUNITY_PAGE_MUTUAL_NEXT_STEPS_WIDGET,
  OPPORTUNITY_PAGE_PEOPLE_TAB_WIDGET,
  OPPORTUNITY_PAGE_QUALIFICATIONS_WIDGET,
  OPPORTUNITY_PAGE_STRATEGIES_TAB_WIDGET,
  OPPORTUNITY_PAGE_SUMMARY_WIDGET,
  OPPORTUNITY_PAGE_WEEKLY_HIGHLIGHTS_WIDGET,
  OPPORTUNITY_PAGE_WIDGET,
} from './opportunity-page/OpportunityPageWidget'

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

/** A widget's entry in WIDGETS, for a widget that always starts the same way. */
export interface WidgetEntry {
  load(): Promise<LoadedWidget>
}

/** A widget's entry in WIDGETS, for a widget that can start in one of the given states (`open`). */
export interface OpenableWidgetEntry<OpenValue extends string> {
  /** Builds the widget, starting in the `open` state if one is given. */
  // Method syntax, so an entry with its own open values still fits in WIDGETS' Record<string, ...> below.
  load(open?: OpenValue): Promise<LoadedWidget>
  /** The `open` values the widget accepts. */
  openValues: readonly OpenValue[]
}

/** All interactive widgets, by the name articles use. */
const WIDGETS = {
  'core-properties': CORE_PROPERTIES_WIDGET,
  'forecast-chart': FORECAST_CHART_WIDGET,
  'opportunity-indicators': OPPORTUNITY_INDICATORS_WIDGET,
  'opportunity-page': OPPORTUNITY_PAGE_WIDGET,

  'opportunity-page-header': OPPORTUNITY_PAGE_HEADER_WIDGET,
  'opportunity-page-compass-tab': OPPORTUNITY_PAGE_COMPASS_TAB_WIDGET,
  'opportunity-page-strategies-tab': OPPORTUNITY_PAGE_STRATEGIES_TAB_WIDGET,
  'opportunity-page-people-tab': OPPORTUNITY_PAGE_PEOPLE_TAB_WIDGET,
  'opportunity-page-indicators': OPPORTUNITY_PAGE_INDICATORS_WIDGET,
  'opportunity-page-core-properties': OPPORTUNITY_PAGE_CORE_PROPERTIES_WIDGET,
  'opportunity-page-meta': OPPORTUNITY_PAGE_META_WIDGET,
  'opportunity-page-activity-details': OPPORTUNITY_PAGE_ACTIVITY_DETAILS_WIDGET,
  'opportunity-page-channel-partners': OPPORTUNITY_PAGE_CHANNEL_PARTNERS_WIDGET,
  'opportunity-page-summary': OPPORTUNITY_PAGE_SUMMARY_WIDGET,
  'opportunity-page-health': OPPORTUNITY_PAGE_HEALTH_WIDGET,
  'opportunity-page-meddpicc': OPPORTUNITY_PAGE_MEDDPICC_WIDGET,
  'opportunity-page-weekly-highlights': OPPORTUNITY_PAGE_WEEKLY_HIGHLIGHTS_WIDGET,
  'opportunity-page-mutual-next-steps': OPPORTUNITY_PAGE_MUTUAL_NEXT_STEPS_WIDGET,
  'opportunity-page-qualifications': OPPORTUNITY_PAGE_QUALIFICATIONS_WIDGET,
  'opportunity-page-closing-strategies': OPPORTUNITY_PAGE_CLOSING_STRATEGIES_WIDGET,
  'opportunity-page-action-plan': OPPORTUNITY_PAGE_ACTION_PLAN_WIDGET,
  'opportunity-page-meetings': OPPORTUNITY_PAGE_MEETINGS_WIDGET,

  health: HEALTH_WIDGET,
  'health-banner': HEALTH_BANNER_WIDGET,
  'health-level': HEALTH_LEVEL_WIDGET,
  'health-history': HEALTH_HISTORY_WIDGET,
  'health-reasons': HEALTH_REASONS_WIDGET,
  'health-actions': HEALTH_ACTIONS_WIDGET,
  'indicators-blockers': INDICATORS_BLOCKERS_WIDGET,
  'indicators-competitors': INDICATORS_COMPETITORS_WIDGET,
  'indicators-activity': INDICATORS_ACTIVITY_WIDGET,

  'explainer-close-date-evidence': CLOSE_DATE_EVIDENCE_WIDGET,
} satisfies Record<string, WidgetEntry | OpenableWidgetEntry<string>>

export type InteractiveWidgetName = keyof typeof WIDGETS

/** The `open` values one widget accepts, or never for a widget without an open option. */
type OpenValueOf<Name extends InteractiveWidgetName> = (typeof WIDGETS)[Name] extends {
  openValues: readonly (infer OpenValue)[]
}
  ? OpenValue
  : never

/** The props, per widget: `open` can only be one of that widget's own open values. */
export type InteractiveWidgetProps = {
  [Name in InteractiveWidgetName]: { name: Name; open?: OpenValueOf<Name> }
}[InteractiveWidgetName]

function isInteractiveWidgetName(name: unknown): name is InteractiveWidgetName {
  return typeof name === 'string' && Object.hasOwn(WIDGETS, name)
}

/**
 * Loads the widget the props name, starting in the `open` state if given. Takes the props as unknown and checks
 * them, because MDX doesn't type-check props: a typo in an article throws here, failing the build.
 */
function loadWidget(name: unknown, open: unknown): Promise<LoadedWidget> {
  if (!isInteractiveWidgetName(name)) {
    throw new Error(
      `<InteractiveWidget name="${String(name)}" />: unknown widget. Valid names: ${Object.keys(WIDGETS).join(', ')}`,
    )
  }
  const entry: WidgetEntry | OpenableWidgetEntry<string> = WIDGETS[name]
  if (open === undefined) return entry.load()
  if (!('openValues' in entry)) {
    throw new Error(`<InteractiveWidget name="${name}" open="${String(open)}" />: this widget has no open option`)
  }
  const openValue = entry.openValues.find((value) => value === open)
  if (openValue === undefined) {
    throw new Error(
      `<InteractiveWidget name="${name}" open="${String(open)}" />: valid open values: ${entry.openValues.join(', ')}`,
    )
  }
  return entry.load(openValue)
}

/**
 * MDX: `<InteractiveWidget name="forecast-chart" />` renders that widget in the shared frame. `open` starts the
 * widget in a given state, for widgets that accept one.
 */
export async function InteractiveWidget({ name, open }: InteractiveWidgetProps) {
  const [widget, copy] = await Promise.all([loadWidget(name, open), getInteractiveWidgetCopy()])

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
