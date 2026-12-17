import { getIndicatorOpportunities } from '@/lib/demo-data/opportunity-indicators'
import { getOpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget, WidgetEntry } from '../InteractiveWidget'
import { IndicatorKey } from './labels'
import { OpportunityIndicators } from './OpportunityIndicators'

/** `open` values: an indicator's details, e.g. `open="health"`. */
const OPEN_VALUES = Object.values(IndicatorKey)

/**
 * The `opportunity-indicators` entry in InteractiveWidget's list: the Indicators section of an opportunity page,
 * for the sample opportunities the widget's text file lists. Articles use
 * `<InteractiveWidget name="opportunity-indicators" />`, or `open="health"` (or another indicator) to start with
 * that indicator's details open, not this directly.
 */
async function loadOpportunityIndicatorsWidget(open?: string): Promise<LoadedWidget> {
  const [company, copy] = await Promise.all([getSampleCompany(), getOpportunityIndicatorsCopy()])
  const opportunities = getIndicatorOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return {
    content: (
      <OpportunityIndicators
        opportunities={opportunities}
        asOf={company.as_of}
        copy={copy}
        initialPanel={OPEN_VALUES.find((key) => key === open)}
      />
    ),
    hint: copy.hint,
  }
}

export const OPPORTUNITY_INDICATORS_WIDGET: WidgetEntry = {
  load: loadOpportunityIndicatorsWidget,
  openValues: OPEN_VALUES,
}
