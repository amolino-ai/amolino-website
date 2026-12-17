import { CRM_LABELS, getCorePropertiesOpportunities } from '@/lib/demo-data/core-properties'
import { getOpportunityIndicatorsCopy } from '@/lib/demo-data/opportunity-indicators-copy'
import { getOpportunityPage, OpportunityPagePiece } from '@/lib/demo-data/opportunity-page'
import { getOpportunityPageCopy } from '@/lib/demo-data/opportunity-page-copy'
import { getSampleCompany } from '@/lib/demo-data/sample-company'
import type { LoadedWidget, WidgetEntry } from '../InteractiveWidget'
import { OpportunityPageMap, OpportunityPagePieceMap } from './OpportunityPageMap'
import type { PieceProps } from './pieces'

/**
 * The opportunity page entries in InteractiveWidget's list. `opportunity-page` is the whole page, drawn as separate
 * pieces; `opportunity-page-<piece>` (e.g. `opportunity-page-meta`) is one piece on its own, for a help page about
 * that piece. Articles use `<InteractiveWidget name="opportunity-page" />` and so on, not these directly.
 */

const PIECE_WIDGET_PREFIX = 'opportunity-page-'

async function loadPieceProps(): Promise<PieceProps> {
  const [company, copy, indicatorsCopy] = await Promise.all([
    getSampleCompany(),
    getOpportunityPageCopy(),
    getOpportunityIndicatorsCopy(),
  ])
  return {
    page: getOpportunityPage(company, copy.opportunityId),
    copy,
    activityBarsLabel: indicatorsCopy.activityBarsLabel,
    coreProperties: getCorePropertiesOpportunities(company, [copy.opportunityId])[0]!,
    crmLabel: CRM_LABELS[company.crm],
  }
}

/** The whole page. */
export async function loadOpportunityPageWidget(): Promise<LoadedWidget> {
  const props = await loadPieceProps()
  return { content: <OpportunityPageMap {...props} />, hint: props.copy.hint }
}

async function loadOpportunityPagePieceWidget(piece: OpportunityPagePiece): Promise<LoadedWidget> {
  const props = await loadPieceProps()
  return { content: <OpportunityPagePieceMap piece={piece} {...props} /> }
}

/** One widget per piece, named `opportunity-page-<piece>`. */
export const OPPORTUNITY_PAGE_PIECE_WIDGETS = Object.fromEntries(
  Object.values(OpportunityPagePiece).map((piece) => [
    `${PIECE_WIDGET_PREFIX}${piece}`,
    { load: () => loadOpportunityPagePieceWidget(piece) },
  ]),
) as Record<`${typeof PIECE_WIDGET_PREFIX}${OpportunityPagePiece}`, WidgetEntry>
