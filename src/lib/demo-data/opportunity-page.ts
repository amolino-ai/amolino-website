/**
 * Data for the Opportunity details overview: a labelled wireframe of the app's opportunity page (Compass tab),
 * drawn as separate pieces.
 * Pure and client-safe: it takes the loaded sample company and returns plain data.
 */
import type { APITimelineItem, MEDDPICCFieldKey, MEDDPICCFullState } from './app-types.generated'
import {
  DocumentKind,
  getDocumentKind,
  getIndicatorOpportunities,
  type IndicatorOpportunity,
} from './opportunity-indicators'
import type { SampleCompany } from './sample-company'

/**
 * The parts of an opportunity page that the wireframe draws as separate boxes, in page order. Each is a widget of its
 * own in InteractiveWidget (`opportunity-details_<piece>_wireframe`), and `opportunity-details_wireframe` puts them all
 * together like the app.
 * A piece links to its help page through pieceLinks in content/product-widgets/opportunity-page.yaml.
 */
export enum OpportunityPagePiece {
  Header = 'header',
  CompassTab = 'compass-tab',
  StrategiesTab = 'strategies-tab',
  PeopleTab = 'people-tab',
  Indicators = 'indicators',
  CoreProperties = 'core-properties',
  Meta = 'meta',
  ActivityDetails = 'activity-details',
  ChannelPartners = 'channel-partners',
  Summary = 'summary',
  Health = 'health',
  Meddpicc = 'meddpicc',
  WeeklyHighlights = 'weekly-highlights',
  MutualNextSteps = 'mutual-next-steps',
  Qualifications = 'qualifications',
  ClosingStrategies = 'closing-strategies',
  ActionPlan = 'action-plan',
  Meetings = 'meetings',
}

/** The areas of the page the pieces sit in: the header row, the tabs row, and the Compass tab's three columns. */
export enum OpportunityPageArea {
  Header = 'header',
  Tabs = 'tabs',
  Details = 'details',
  Feed = 'feed',
  Playbook = 'playbook',
}

/** Which area each piece sits in (OpportunityDetails.tsx and CompassTab/CompassTab.tsx in the app). */
export const PIECE_AREAS: Record<OpportunityPagePiece, OpportunityPageArea> = {
  [OpportunityPagePiece.Header]: OpportunityPageArea.Header,
  [OpportunityPagePiece.CompassTab]: OpportunityPageArea.Tabs,
  [OpportunityPagePiece.StrategiesTab]: OpportunityPageArea.Tabs,
  [OpportunityPagePiece.PeopleTab]: OpportunityPageArea.Tabs,
  [OpportunityPagePiece.Indicators]: OpportunityPageArea.Details,
  [OpportunityPagePiece.CoreProperties]: OpportunityPageArea.Details,
  [OpportunityPagePiece.Meta]: OpportunityPageArea.Details,
  [OpportunityPagePiece.ActivityDetails]: OpportunityPageArea.Details,
  [OpportunityPagePiece.ChannelPartners]: OpportunityPageArea.Details,
  [OpportunityPagePiece.Summary]: OpportunityPageArea.Feed,
  [OpportunityPagePiece.Health]: OpportunityPageArea.Feed,
  [OpportunityPagePiece.Meddpicc]: OpportunityPageArea.Feed,
  [OpportunityPagePiece.WeeklyHighlights]: OpportunityPageArea.Feed,
  [OpportunityPagePiece.MutualNextSteps]: OpportunityPageArea.Feed,
  [OpportunityPagePiece.Qualifications]: OpportunityPageArea.Playbook,
  [OpportunityPagePiece.ClosingStrategies]: OpportunityPageArea.Playbook,
  [OpportunityPagePiece.ActionPlan]: OpportunityPageArea.Playbook,
  [OpportunityPagePiece.Meetings]: OpportunityPageArea.Playbook,
}

/** The pieces in one area, in page order. */
export function getPiecesInArea(area: OpportunityPageArea): OpportunityPagePiece[] {
  return Object.values(OpportunityPagePiece).filter((piece) => PIECE_AREAS[piece] === area)
}

/** MEDDPICC fields in the order the Playbook's Qualifications badges show them (QualificationCriterionCard/helpers.tsx). */
export const MEDDPICC_FIELD_ORDER: readonly MEDDPICCFieldKey[] = [
  'metrics',
  'economic_buyer',
  'decision_criteria',
  'decision_process',
  'paper_process',
  'identify_pain',
  'champion',
  'competition',
]

/** How a Qualifications badge is coloured (MeddpiccWidget/helpers.tsx getBadgeStyle). */
export enum QualificationStatus {
  /** "Identified" or confirmed: green. */
  Positive = 'positive',
  /** "Risk": the field is working against the deal. */
  Risk = 'risk',
  /** "Unknown": not discussed yet, grey. */
  Unknown = 'unknown',
}

export function getQualificationStatus(state: MEDDPICCFullState | null | undefined): QualificationStatus {
  if (state === 'identified' || state === 'confirmed') return QualificationStatus.Positive
  if (state === 'negative') return QualificationStatus.Risk
  return QualificationStatus.Unknown
}

/** How many of the opportunity's documents are files and emails, as Meta's Source row counts them. */
export interface SourceCounts {
  files: number
  emails: number
}

export function countSources(timeline: readonly APITimelineItem[]): SourceCounts {
  const ids = new Set(timeline.flatMap((item) => item.document_ids))
  const kinds = [...ids].map(getDocumentKind)
  return {
    files: kinds.filter((kind) => kind === DocumentKind.File).length,
    emails: kinds.filter((kind) => kind === DocumentKind.Email).length,
  }
}

export interface OpportunityPage {
  /** The Indicators section, built the same way as the Health indicators widget. */
  indicators: IndicatorOpportunity
  // Core properties come from core-properties.ts, shared with the Core properties widget.
  ownerName: string
  pipelineName: string
  products: string[]
  sources: SourceCounts
  /** The date of the first health point, which the sample records on the day the opportunity was created. */
  createdDate: string | null
  /** The sample's "today". */
  lastUpdateDate: string
  healthSummary: string | null
  qualifications: { field: MEDDPICCFieldKey; status: QualificationStatus }[]
  /** The Feed's MEDDPICC notes, in the order the sample gives them. */
  meddpiccNotes: { field: MEDDPICCFieldKey; text: string }[]
  /** Mutual next steps: what's agreed and by when. */
  nextSteps: { action: string; dueDate: string }[]
  /** The People tab's count. */
  peopleCount: number
}

/** Builds the wireframe's data for one sample opportunity. Throws on an unknown id or a missing owner or pipeline. */
export function getOpportunityPage(company: SampleCompany, id: string): OpportunityPage {
  const [indicators] = getIndicatorOpportunities(company, [id])
  const opp = company.opportunities.find((o) => o.id === id)!
  const owner = company.team.find((member) => member.id === opp.owner_id)
  if (!owner) throw new Error(`Sample opportunity "${id}" has unknown owner "${opp.owner_id}"`)
  const pipeline = company.pipelines.find((p) => p.id === opp.pipeline_id)
  if (!pipeline) throw new Error(`Sample opportunity "${id}" has unknown pipeline "${opp.pipeline_id}"`)
  const fields = opp.meddpicc?.fields

  return {
    indicators: indicators!,
    ownerName: owner.name,
    pipelineName: pipeline.name,
    products: opp.products ?? [],
    sources: countSources(opp.activity ?? []),
    createdDate: opp.health_history?.[0]?.date ?? null,
    lastUpdateDate: company.as_of,
    healthSummary: opp.health.health_explanation?.health_reasons_summary ?? null,
    qualifications: MEDDPICC_FIELD_ORDER.map((field) => ({
      field,
      status: getQualificationStatus(fields?.[field]?.state),
    })),
    meddpiccNotes: (opp.meddpicc?.summary ?? []).filter((note) => note.text.trim().length > 0),
    nextSteps: (opp.next_steps?.actions ?? []).map((step) => ({ action: step.action, dueDate: step.due_date })),
    peopleCount: opp.stakeholders?.length ?? 0,
  }
}
