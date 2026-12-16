import { getIndicatorOpportunities } from '@/lib/demo-data/opportunity-indicators'
import { getOpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget } from '../InteractiveWidget'
import { OpportunityIndicators } from './OpportunityIndicators'

/**
 * The `opportunity-indicators` entry in InteractiveWidget's list: the Indicators section of an opportunity page,
 * for the sample opportunities the widget's text file lists. Articles use
 * `<InteractiveWidget name="opportunity-indicators" />`, not this directly.
 */
export async function loadOpportunityIndicatorsWidget(): Promise<LoadedWidget> {
  const [company, copy] = await Promise.all([getSampleCompany(), getOpportunityIndicatorsCopy()])
  const opportunities = getIndicatorOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return {
    content: <OpportunityIndicators opportunities={opportunities} asOf={company.as_of} copy={copy} />,
    hint: copy.hint,
  }
}
