import { getOpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { getOpportunityPage, type OpportunityPageView } from '@/lib/demo-data/opportunity-page'
import { getOpportunityPageCopy } from '@/lib/demo-data/opportunity-page-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget } from '../InteractiveWidget'
import { OpportunityPageMap } from './OpportunityPageMap'

/**
 * The opportunity page entries in InteractiveWidget's list: labelled wireframes of an opportunity page's Compass
 * tab, for the sample opportunity the widgets' text file names. `opportunity-page` shows all three columns;
 * `opportunity-page-details`, `-feed` and `-playbook` show one column each. Articles use
 * `<InteractiveWidget name="opportunity-page" />` and so on, not this directly.
 */
export async function loadOpportunityPageWidget(view: OpportunityPageView): Promise<LoadedWidget> {
  const [company, copy, indicatorsCopy] = await Promise.all([
    getSampleCompany(),
    getOpportunityPageCopy(),
    getOpportunityIndicatorsCopy(),
  ])
  return {
    content: (
      <OpportunityPageMap
        view={view}
        page={getOpportunityPage(company, copy.opportunityId)}
        copy={copy}
        activityBarsLabel={indicatorsCopy.activityBarsLabel}
      />
    ),
    hint: copy.views[view].hint,
  }
}
