import { CRM_LABELS, getCorePropertiesOpportunities } from '@/lib/demo-data/core-properties'
import { getCorePropertiesCopy } from '@/lib/demo-data/core-properties-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget, OpenableWidgetEntry } from '../InteractiveWidget'
import { CoreProperties } from './CoreProperties'

/** `open` values: `open="close-date-history"` starts with the Close date history open. */
const CLOSE_DATE_HISTORY = 'close-date-history'
type CorePropertiesOpenValue = typeof CLOSE_DATE_HISTORY

/**
 * The `opportunity-details_core-properties` entry in InteractiveWidget's list: Core properties and its Close date
 * history, for the sample opportunities the widget's text file lists. Articles use
 * `<InteractiveWidget name="opportunity-details_core-properties" />`, not this directly.
 */
async function loadCorePropertiesWidget(open?: CorePropertiesOpenValue): Promise<LoadedWidget> {
  const [company, copy] = await Promise.all([getSampleCompany(), getCorePropertiesCopy()])
  const opportunities = getCorePropertiesOpportunities(
    company,
    copy.opportunities.map((option) => option.id),
  )
  return {
    content: (
      <CoreProperties
        opportunities={opportunities}
        asOf={company.as_of}
        crmLabel={CRM_LABELS[company.crm]}
        copy={copy}
        initiallyOpen={open === CLOSE_DATE_HISTORY}
      />
    ),
    hint: copy.hint,
  }
}

export const CORE_PROPERTIES_WIDGET: OpenableWidgetEntry<CorePropertiesOpenValue> = {
  load: loadCorePropertiesWidget,
  openValues: [CLOSE_DATE_HISTORY],
}
