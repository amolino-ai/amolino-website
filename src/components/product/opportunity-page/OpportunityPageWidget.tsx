import { CRM_LABELS, getCorePropertiesOpportunities } from '@/lib/demo-data/core-properties'
import { getOpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { getOpportunityPage, OpportunityPagePiece } from '@/lib/demo-data/opportunity-page'
import { getOpportunityPageCopy } from '@/lib/demo-data/opportunity-page-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import { getSampleStrategies } from '@/lib/demo-data/sample-strategies'
import type { LoadedWidget, WidgetEntry } from '../InteractiveWidget'
import { OpportunityPageMap, OpportunityPagePieceMap } from './OpportunityPageMap'
import type { PieceProps } from './pieces'

/**
 * The opportunity page widgets in InteractiveWidget's list: the whole page (`opportunity-details_wireframe`), and each piece on
 * its own (`opportunity-details_meta_wireframe` and so on), for a help page about that piece.
 */

async function loadPieceProps(): Promise<PieceProps> {
  const [company, copy, indicatorsCopy, strategies] = await Promise.all([
    getSampleCompany(),
    getOpportunityPageCopy(),
    getOpportunityIndicatorsCopy(),
    getSampleStrategies(),
  ])
  if (strategies.opportunityId !== copy.opportunityId) {
    throw new Error(`The sample strategies are for "${strategies.opportunityId}", not "${copy.opportunityId}"`)
  }
  return {
    page: getOpportunityPage(company, copy.opportunityId),
    copy,
    activityBarsLabel: indicatorsCopy.activityBarsLabel,
    coreProperties: getCorePropertiesOpportunities(company, [copy.opportunityId])[0]!,
    strategies,
    crmLabel: CRM_LABELS[company.crm],
  }
}

/** The whole page. */
async function loadOpportunityPageWidget(): Promise<LoadedWidget> {
  const props = await loadPieceProps()
  return { content: <OpportunityPageMap {...props} />, hint: props.copy.hint }
}

async function loadOpportunityPagePieceWidget(piece: OpportunityPagePiece): Promise<LoadedWidget> {
  const props = await loadPieceProps()
  return { content: <OpportunityPagePieceMap piece={piece} {...props} /> }
}

export const OPPORTUNITY_PAGE_WIDGET: WidgetEntry = { load: loadOpportunityPageWidget }

export const OPPORTUNITY_PAGE_HEADER_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Header),
}
export const OPPORTUNITY_PAGE_COMPASS_TAB_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.CompassTab),
}
export const OPPORTUNITY_PAGE_STRATEGIES_TAB_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.StrategiesTab),
}
export const OPPORTUNITY_PAGE_PEOPLE_TAB_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.PeopleTab),
}
export const OPPORTUNITY_PAGE_INDICATORS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Indicators),
}
export const OPPORTUNITY_PAGE_CORE_PROPERTIES_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.CoreProperties),
}
export const OPPORTUNITY_PAGE_META_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Meta),
}
export const OPPORTUNITY_PAGE_ACTIVITY_DETAILS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.ActivityDetails),
}
export const OPPORTUNITY_PAGE_CHANNEL_PARTNERS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.ChannelPartners),
}
export const OPPORTUNITY_PAGE_SUMMARY_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Summary),
}
export const OPPORTUNITY_PAGE_HEALTH_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Health),
}
export const OPPORTUNITY_PAGE_MEDDPICC_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Meddpicc),
}
export const OPPORTUNITY_PAGE_WEEKLY_HIGHLIGHTS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.WeeklyHighlights),
}
export const OPPORTUNITY_PAGE_MUTUAL_NEXT_STEPS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.MutualNextSteps),
}
export const OPPORTUNITY_PAGE_QUALIFICATIONS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Qualifications),
}
export const OPPORTUNITY_PAGE_CLOSING_STRATEGIES_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.ClosingStrategies),
}
export const OPPORTUNITY_PAGE_ACTION_PLAN_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.ActionPlan),
}
export const OPPORTUNITY_PAGE_MEETINGS_WIDGET: WidgetEntry = {
  load: () => loadOpportunityPagePieceWidget(OpportunityPagePiece.Meetings),
}
