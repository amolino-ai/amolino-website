import {
  getIndicatorOpportunities,
  type IndicatorOpportunity,
  type IndicatorPart,
} from '@/lib/demo-data/opportunity-indicators'
import {
  getOpportunityIndicatorsCopy,
  type OpportunityIndicatorsCopy,
} from '@/lib/demo-data/opportunity-indicators-copy'
import { getSampleCompany, type SampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget, OpenableWidgetEntry, WidgetEntry } from '../InteractiveWidget'
import { IndicatorKey } from './labels'
import { OpportunityIndicatorPart } from './OpportunityIndicatorPart'
import { OpportunityIndicators } from './OpportunityIndicators'

/** The sample company, the widget's text, and the switcher's opportunities, shared by the widget and its parts. */
async function loadIndicatorData(): Promise<{
  company: SampleCompany
  copy: OpportunityIndicatorsCopy
  opportunities: IndicatorOpportunity[]
}> {
  const [company, copy] = await Promise.all([getSampleCompany(), getOpportunityIndicatorsCopy()])
  const opportunities = getIndicatorOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return { company, copy, opportunities }
}

/** `open` values: an indicator's details, e.g. `open="health"`. */
const OPEN_VALUES = Object.values(IndicatorKey)

/**
 * The `opportunity-details_health-indicators` entry in InteractiveWidget's list: the Indicators section of an opportunity page,
 * for the sample opportunities the widget's text file lists. Articles use
 * `<InteractiveWidget name="opportunity-details_health-indicators" />`, or `open="health"` (or another indicator) to start with
 * that indicator's details open, not this directly.
 */
async function loadOpportunityIndicatorsWidget(open?: IndicatorKey): Promise<LoadedWidget> {
  const { company, copy, opportunities } = await loadIndicatorData()
  return {
    content: (
      <OpportunityIndicators opportunities={opportunities} asOf={company.as_of} copy={copy} initialPanel={open} />
    ),
    hint: copy.hint,
  }
}

export const OPPORTUNITY_INDICATORS_WIDGET: OpenableWidgetEntry<IndicatorKey> = {
  load: loadOpportunityIndicatorsWidget,
  openValues: OPEN_VALUES,
}

/** One part of the widget on its own, with the sample deal switcher, e.g. `<InteractiveWidget name="opportunity-details_health-indicators_health-reasons" />`. */
async function loadIndicatorPartWidget(part: IndicatorPart): Promise<LoadedWidget> {
  const { company, copy, opportunities } = await loadIndicatorData()
  return {
    content: <OpportunityIndicatorPart part={part} opportunities={opportunities} asOf={company.as_of} copy={copy} />,
    hint: copy.partHints[part],
  }
}

export const HEALTH_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health') }
export const HEALTH_BANNER_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health-banner') }
export const HEALTH_LEVEL_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health-level') }
export const HEALTH_HISTORY_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health-history') }
export const HEALTH_REASONS_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health-reasons') }
export const HEALTH_ACTIONS_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('health-actions') }
export const INDICATORS_BLOCKERS_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('indicators-blockers') }
export const INDICATORS_COMPETITORS_WIDGET: WidgetEntry = {
  load: () => loadIndicatorPartWidget('indicators-competitors'),
}
export const INDICATORS_ACTIVITY_WIDGET: WidgetEntry = { load: () => loadIndicatorPartWidget('indicators-activity') }
