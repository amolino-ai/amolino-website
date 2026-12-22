import type { IndicatorOpportunity } from '@/lib/demo-data/opportunity-indicators'
import type { OpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { CloseDateBanner } from './CloseDateBanner'
import { HealthHistoryChart } from './HealthHistoryChart'
import { HealthLevel } from './HealthLevel'
import { ReasonsSection } from './Reasons'

interface HealthPanelProps {
  opportunity: IndicatorOpportunity
  asOf: string
  copy: OpportunityIndicatorsCopy
}

/** The Health drawer (HealthDrawerContent.tsx), down to Reasons. */
export function HealthPanel({ opportunity, asOf, copy }: HealthPanelProps) {
  return (
    <div>
      <div className="space-y-4 p-4">
        <CloseDateBanner kind={opportunity.banner.kind} closeDate={opportunity.banner.closeDate} />
        <HealthLevel category={opportunity.category} />
        <HealthHistoryChart
          key={opportunity.id}
          history={opportunity.healthHistory}
          healthScore={opportunity.healthScore}
          asOf={asOf}
          copy={copy}
        />
      </div>
      <ReasonsSection key={opportunity.id} reasons={opportunity.reasons} />
    </div>
  )
}
