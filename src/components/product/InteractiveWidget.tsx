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
import {
  GONE_SILENT_WIDGET,
  HOLLOW_QUALIFICATION_WIDGET,
  MISSING_CLOSE_AMOUNT_WIDGET,
  NEXT_STEP_MISSING_WIDGET,
  PAST_CLOSE_DATE_WIDGET,
  PIPELINE_PATTERNS_WIDGET,
  PIPELINE_PATTERNS_WIREFRAME_WIDGET,
  PUSHED_IN_WIDGET,
  SALES_CYCLE_WINDOWS_WIDGET,
  SLIPPING_WIDGET,
  STALLED_WIDGET,
  THIN_STAKEHOLDER_ENGAGEMENT_WIDGET,
  ZOMBIE_WIDGET,
} from './pipeline-patterns/PipelinePatternsWidget'
import {
  ACTION_PLAN_WIDGET,
  ACTION_PLAN_WIREFRAME_WIDGET,
  BUILD_STRATEGIES_WIDGET,
  SITUATIONS_WIREFRAME_WIDGET,
  STEPS_TO_ACTIONS_WIDGET,
  STRATEGIES_WIREFRAME_WIDGET,
  STRATEGY_DETAILS_WIDGET,
} from './strategies/StrategiesWidget'

/**
 * Every interactive product widget goes through this component. Articles write
 * `<InteractiveWidget name="dashboard_forecast-chart" />`; the name picks an entry from WIDGETS below, and this
 * component draws the shared frame around it: the card, the "Sample data" badge and the widget's hint.
 *
 * Some widgets can start in a given state, so one widget can show the right thing wherever an article uses it:
 * `<InteractiveWidget name="opportunity-details_health-indicators" open="health" />` starts with the Health details
 * open. A widget lists the `open` values it accepts in its WIDGETS entry.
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

/**
 * All interactive widgets, by the name articles use. Names follow `page_section_widget`: the app page, the section
 * on it (left out when the widget is the whole section) and the widget. Underscores separate the parts; hyphens join
 * words within a part. See docs/interactive_widget_naming.md.
 */
const WIDGETS = {
  // Dashboard
  'dashboard_forecast-chart': FORECAST_CHART_WIDGET,

  // Opportunity details: whole sections
  'opportunity-details_health-indicators': OPPORTUNITY_INDICATORS_WIDGET,
  'opportunity-details_core-properties': CORE_PROPERTIES_WIDGET,

  // Opportunity details: Health indicators, one part at a time
  'opportunity-details_health-indicators_health-rating': HEALTH_WIDGET,
  'opportunity-details_health-indicators_close-date-banner': HEALTH_BANNER_WIDGET,
  'opportunity-details_health-indicators_health-level': HEALTH_LEVEL_WIDGET,
  'opportunity-details_health-indicators_health-history': HEALTH_HISTORY_WIDGET,
  'opportunity-details_health-indicators_health-reasons': HEALTH_REASONS_WIDGET,
  'opportunity-details_health-indicators_suggested-actions': HEALTH_ACTIONS_WIDGET,
  'opportunity-details_health-indicators_blockers': INDICATORS_BLOCKERS_WIDGET,
  'opportunity-details_health-indicators_competitors': INDICATORS_COMPETITORS_WIDGET,
  'opportunity-details_health-indicators_activity': INDICATORS_ACTIVITY_WIDGET,

  // Opportunity details: Core properties explainers
  'opportunity-details_core-properties_close-date-evidence': CLOSE_DATE_EVIDENCE_WIDGET,

  // Opportunity details: wireframe of the whole page, and of each piece
  'opportunity-details_wireframe': OPPORTUNITY_PAGE_WIDGET,
  'opportunity-details_header_wireframe': OPPORTUNITY_PAGE_HEADER_WIDGET,
  'opportunity-details_compass-tab_wireframe': OPPORTUNITY_PAGE_COMPASS_TAB_WIDGET,
  'opportunity-details_strategies-tab_wireframe': OPPORTUNITY_PAGE_STRATEGIES_TAB_WIDGET,
  'opportunity-details_people-tab_wireframe': OPPORTUNITY_PAGE_PEOPLE_TAB_WIDGET,
  'opportunity-details_health-indicators_wireframe': OPPORTUNITY_PAGE_INDICATORS_WIDGET,
  'opportunity-details_core-properties_wireframe': OPPORTUNITY_PAGE_CORE_PROPERTIES_WIDGET,
  'opportunity-details_meta_wireframe': OPPORTUNITY_PAGE_META_WIDGET,
  'opportunity-details_activity-details_wireframe': OPPORTUNITY_PAGE_ACTIVITY_DETAILS_WIDGET,
  'opportunity-details_channel-partners_wireframe': OPPORTUNITY_PAGE_CHANNEL_PARTNERS_WIDGET,
  'opportunity-details_summary_wireframe': OPPORTUNITY_PAGE_SUMMARY_WIDGET,
  'opportunity-details_health_wireframe': OPPORTUNITY_PAGE_HEALTH_WIDGET,
  'opportunity-details_meddpicc_wireframe': OPPORTUNITY_PAGE_MEDDPICC_WIDGET,
  'opportunity-details_weekly-highlights_wireframe': OPPORTUNITY_PAGE_WEEKLY_HIGHLIGHTS_WIDGET,
  'opportunity-details_mutual-next-steps_wireframe': OPPORTUNITY_PAGE_MUTUAL_NEXT_STEPS_WIDGET,
  'opportunity-details_qualifications_wireframe': OPPORTUNITY_PAGE_QUALIFICATIONS_WIDGET,
  'opportunity-details_closing-strategies_wireframe': OPPORTUNITY_PAGE_CLOSING_STRATEGIES_WIDGET,
  'opportunity-details_action-plan_wireframe': OPPORTUNITY_PAGE_ACTION_PLAN_WIDGET,
  'opportunity-details_meetings_wireframe': OPPORTUNITY_PAGE_MEETINGS_WIDGET,

  // Pipeline patterns: the whole page as a wireframe and live, and the time limits its patterns share
  'pipeline-patterns_wireframe': PIPELINE_PATTERNS_WIREFRAME_WIDGET,
  'pipeline-patterns_all-groups': PIPELINE_PATTERNS_WIDGET,
  'pipeline-patterns_sales-cycle-windows': SALES_CYCLE_WINDOWS_WIDGET,

  // Pipeline patterns: one card at a time, by group
  'pipeline-patterns_decaying_stalled': STALLED_WIDGET,
  'pipeline-patterns_decaying_slipping': SLIPPING_WIDGET,
  'pipeline-patterns_decaying_zombie': ZOMBIE_WIDGET,
  'pipeline-patterns_decaying_gone-silent': GONE_SILENT_WIDGET,
  'pipeline-patterns_decaying_pushed-in': PUSHED_IN_WIDGET,
  'pipeline-patterns_bad-crm-hygiene_past-close-date': PAST_CLOSE_DATE_WIDGET,
  'pipeline-patterns_bad-crm-hygiene_missing-close-amount': MISSING_CLOSE_AMOUNT_WIDGET,
  'pipeline-patterns_execution-risk_hollow-qualification': HOLLOW_QUALIFICATION_WIDGET,
  'pipeline-patterns_execution-risk_next-step-missing': NEXT_STEP_MISSING_WIDGET,
  'pipeline-patterns_execution-risk_thin-stakeholder-engagement': THIN_STAKEHOLDER_ENGAGEMENT_WIDGET,

  // Strategies and action plan: the wireframes, the live widgets, and how one becomes the other
  strategies_wireframe: STRATEGIES_WIREFRAME_WIDGET,
  strategies_situations_wireframe: SITUATIONS_WIREFRAME_WIDGET,
  'strategies_strategy-details': STRATEGY_DETAILS_WIDGET,
  'strategies_build-strategies': BUILD_STRATEGIES_WIDGET,
  'strategies_steps-to-actions': STEPS_TO_ACTIONS_WIDGET,
  'strategies_action-plan': ACTION_PLAN_WIDGET,
  'strategies_action-plan_wireframe': ACTION_PLAN_WIREFRAME_WIDGET,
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
 * MDX: `<InteractiveWidget name="dashboard_forecast-chart" />` renders that widget in the shared frame. `open` starts
 * the widget in a given state, for widgets that accept one.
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
