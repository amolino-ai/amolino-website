import type { MEDDPICCFieldKey } from '@/lib/demo-data/app-types.generated'
import { QualificationStatus } from '@/lib/demo-data/opportunity-page'

/**
 * Text written into the app's opportunity page components, so the wireframe uses the app's own words.
 * Paths are under app/web/components/pages/OpportunityDetailsPage/ in the app repo. Sample text and
 * website-only text live in content/product-widgets/opportunity-page.yaml.
 */
export const PAGE_LABELS = {
  /** OpportunityDetailsHeader/OpportunityPrevNextPicker/OpportunityPrevNextPicker.tsx */
  opportunities: 'Opportunities',
  /** OpportunityDetails.tsx: tabs */
  tabs: { compass: 'Compass', strategies: 'Strategies', people: 'People' },
  /** ManageOpportunity/ManageOpportunity.tsx */
  markAs: 'Mark as',
  /** CompassTab/CompassTab.tsx: column titles */
  columns: { details: 'Details', feed: 'Feed', playbook: 'Playbook' },
  /** CompassTab/Details/Details.tsx: section labels (shown in capitals). Indicators comes from the Indicators widget. */
  sections: {
    coreProperties: 'Core properties',
    meta: 'Meta',
    activityDetails: 'Activity details',
    channelPartners: 'Channel partners',
  },
  /** Details/CorePropertiesContent/CorePropertiesContent.tsx: the data source tab */
  amolinoSource: 'Amolino',
  /** Details/CorePropertiesContent/CorePropertiesBlock/CorePropertiesBlock.tsx */
  value: 'Value',
  estCloseDate: 'Est. close date',
  forecastCategory: 'Forecast category',
  /** Details/MetaContent/MetaContent.tsx */
  owner: 'Owner',
  pipeline: 'Pipeline',
  product: 'Product',
  source: 'Source',
  /** Details/ActivityDetailsContent/ActivityDetailsContent.tsx */
  createdDate: 'Created date',
  lastUpdateDate: 'Last update date',
  actualCloseDate: 'Actual close date',
  /** Details/ChannelPartnersContent/ChannelPartnersContent.tsx */
  channelPartners: ['Vendor', 'Distributor', 'Reseller'],
  clear: 'Clear',
  /** The app's placeholder for an empty value */
  empty: '-',
  /** Feed/Summary/Summary.tsx */
  summaryTitle: 'What is this opportunity about?',
  /** Feed/Health/Health.tsx */
  healthTitle: 'Health',
  /** Feed/Qualifications/Qualifications.tsx */
  meddpiccTitle: 'MEDDPICC',
  /** Feed/Summary, Health, Qualifications */
  readMore: 'Read more',
  /** Feed/Highlights/Highlights.tsx */
  weeklyHighlights: 'Weekly highlights',
  allHighlights: 'All highlights',
  /** Feed/MutualNextSteps/MutualNextSteps.tsx and MutualNextStepsEmptyState.tsx */
  nextStepsTitle: 'Mutual next steps',
  nextStepsDescription: 'Best things to do to move the opportunity forward.',
  nextStepsEmptyTitle: 'Amolino is monitoring this opportunity for next steps.',
  nextStepsEmptyDescription: 'Once we identify mutual next steps from customer interactions, they will live here.',
  /** Playbook/Qualifications/Qualifications.tsx */
  qualifications: 'Qualifications',
  view: 'View',
  /** Playbook/ClosingStrategies/ClosingStrategies.tsx */
  closingStrategies: 'Closing strategies',
  viewAll: 'View all',
  /** Playbook/ActionPlan/ActionPlan.tsx, ActionDueDate.tsx and ActionPlanPreviewCard.tsx */
  actionPlan: 'Action plan',
  allActions: 'All actions',
  due: 'Due:',
  relatedStrategies: 'Related strategies',
  /** Playbook/Meetings/Meetings.tsx and Meetings/helpers.ts */
  meetings: 'Meetings',
  meetingsEmptyTitle: 'Amolino is waiting for meeting activity.',
  meetingsEmptyDescription: 'Once meetings are recorded or uploaded for this opportunity, they will live here.',
} as const

/** Playbook/Qualifications/QualificationCriterionCard/helpers.tsx: badge letters, some with a subscript. */
export const MEDDPICC_LETTERS: Record<MEDDPICCFieldKey, { letter: string; subscript?: string }> = {
  metrics: { letter: 'M' },
  economic_buyer: { letter: 'E' },
  decision_criteria: { letter: 'D', subscript: 'c' },
  decision_process: { letter: 'D', subscript: 'p' },
  paper_process: { letter: 'P' },
  identify_pain: { letter: 'I' },
  champion: { letter: 'C', subscript: 'h' },
  competition: { letter: 'C', subscript: 'o' },
}

/** Playbook/Qualifications/MeddpiccWidget/helpers.tsx: MeddpiccCriterionLabel */
export const MEDDPICC_NAMES: Record<MEDDPICCFieldKey, string> = {
  metrics: 'Metrics',
  economic_buyer: 'Economic buyer',
  decision_criteria: 'Decision criteria',
  decision_process: 'Decision process',
  paper_process: 'Paper process',
  identify_pain: 'Identify pain',
  champion: 'Champion',
  competition: 'Competition',
}

/** MeddpiccWidget/helpers.tsx getBadgeStyle: each status's name and badge colours (nearest semantic tokens). */
export const QUALIFICATION_STYLES: Record<QualificationStatus, { name: string; badge: string }> = {
  [QualificationStatus.Positive]: { name: 'Identified', badge: 'bg-success-100 text-success-800' },
  [QualificationStatus.Risk]: { name: 'Risk', badge: 'bg-warning-100 text-warning-800' },
  [QualificationStatus.Unknown]: { name: 'Unknown', badge: 'bg-neutral-200 text-neutral-700' },
}
