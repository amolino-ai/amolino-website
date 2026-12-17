/**
 * Text written into the app's Core properties components, copied here so the widget reads like Amolino. Paths are
 * under app/web/components/pages/OpportunityDetailsPage/CompassTab/Details/CorePropertiesContent/. Website-only
 * text is in content/product-widgets/core-properties.yaml.
 */
export const CORE_PROPERTIES_LABELS = {
  /** CorePropertiesContent.tsx: the Amolino tab. The CRM tab is the CRM's name (CRM_LABELS). */
  amolinoSource: 'Amolino',
  /** CorePropertiesBlock/CorePropertiesBlock.tsx */
  value: 'Value',
  estCloseDate: 'Est. close date',
  stage: 'Stage',
  forecastCategory: 'Forecast category',
  viewCloseDateHistory: 'View close date history',
  /** CorePropertiesBlock/CloseDatePanel/CloseDatePanel.tsx */
  panelTitle: 'Close date history',
  originalClose: 'Original close',
  currentClose: 'Current close',
  netSlip: 'Net slip',
  revisions: 'Revisions',
  trendLine: 'Trend line',
  revisionLog: 'revision log',
  /** CloseDateTrendChart/CloseDateTrendChart.tsx: legend and axis labels */
  legend: { closeDate: 'Close date over time', timeline: 'Timeline', pulledIn: 'Pulled-in', pushedOut: 'Pushed-out' },
  axisUpdated: 'Updated at',
  axisCloseDate: 'Set date',
  /** CloseDateTrendChart/helpers.tsx: the tooltip */
  directions: { initial: 'Initial', 'pushed-out': 'Pushed out', 'pulled-in': 'Pulled in' },
  updatedOn: 'Updated on',
  newCloseDate: 'New close date',
  /** CloseDatePanel/CloseDateRevisionItem: who made the change, and the first entry's text */
  crmAuthor: 'CRM',
  amolinoInitial: 'Amolino set estimated initial close date',
  crmInitial: 'CRM set initial close date',
  initialBadge: 'Initial',
} as const

/** CloseDatePanel/helpers.ts formatNetSlip. */
export function formatNetSlipLabel(unit: 'days' | 'months', amount: number): string {
  if (amount === 0) return '0 days'
  const sign = amount > 0 ? '+' : '-'
  const size = Math.abs(amount)
  if (unit === 'days') return `${sign}${size} ${size === 1 ? 'day' : 'days'}`
  return `~ ${sign}${size} ${size === 1 ? 'month' : 'months'}`
}

/** CloseDateRevisionItem: the badge on each change. */
export function formatDaysBadge(days: number): string {
  return `${days > 0 ? '+' : '-'}${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'}`
}
