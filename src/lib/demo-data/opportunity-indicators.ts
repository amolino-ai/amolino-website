/**
 * Data for the opportunity Indicators widget: Health, Blockers, Competitors and Activity.
 * Mirrors the app's logic in app/web/components/pages/OpportunityDetailsPage/CompassTab/Details/IndicatorsContent,
 * measured from the sample's `as_of` date instead of the real today, so the widget never goes stale.
 *
 * Pure functions only (no file access), so the client component can import them too.
 */
import {
  getHealthCategory,
  HealthChangeIndicator,
  type APITimelineItem,
  type BlockerItem,
  type Competitor,
  type HealthReason,
  type OpportunityHealthCategory,
  type OpportunityHighlight,
} from './app-types.generated'
import { addDays } from './forecast-derive'
import { formatDate } from './format'
import type { HealthHistoryPoint, SampleCompany } from './sample-company'

/** The Activity indicator shows this many days of activity (DAYS_COUNT in IndicatorsContent/ActivityChart). */
export const PAST_ACTIVITY_DAYS = 30

/** HealthDrawerContent/helpers.ts: Periods. The values match the app's enum. */
export enum HealthPeriod {
  Week = 'week',
  Month = 'month',
  SixMonths = 'six_months',
  All = 'all',
}

/** The order of the period tabs, and the one open by default (HealthDrawerContent: useState(Periods.Month)). */
export const HEALTH_PERIODS = [HealthPeriod.Week, HealthPeriod.Month, HealthPeriod.SixMonths, HealthPeriod.All] as const
export const DEFAULT_HEALTH_PERIOD = HealthPeriod.Month

const DAYS_IN_WEEK = 7
const MONTHS_IN_HALF_YEAR = 6

/**
 * Parts of the Indicators widget that an article can show on their own, each with the sample deal switcher:
 * `<InteractiveWidget name="opportunity-details_health-indicators_health-reasons" />`. These are the parts' own ids;
 * the widget names are in InteractiveWidget's WIDGETS list.
 */
export const INDICATOR_PARTS = [
  'health',
  'health-banner',
  'health-level',
  'health-history',
  'health-reasons',
  'health-actions',
  'indicators-blockers',
  'indicators-competitors',
  'indicators-activity',
] as const
export type IndicatorPart = (typeof INDICATOR_PARTS)[number]

/** The three close-date banners in HealthCloseDate/helpers.tsx. */
export enum HealthBannerKind {
  Missed = 'missed',
  LikelyToMiss = 'likely_to_miss',
  OnTrack = 'on_track',
}

/** HealthCloseDate/helpers.tsx: a future close date with health at or below this is "Likely to miss". */
const LIKELY_TO_MISS_MAX_SCORE = 0.5

/** AvatarsList.tsx shows this many avatars, then "+N". */
export const MAX_AVATARS = 3

/** Timeline/helpers.tsx getDocumentIconByIds: the document id's prefix says what it is. */
export enum DocumentKind {
  Email = 'email',
  File = 'file',
  Other = 'other',
}
const EMAIL_PREFIX = 'email_'
const FILE_PREFIX = 'file_'

export interface HealthBanner {
  kind: HealthBannerKind
  closeDate: string
}

export interface IndicatorOpportunity {
  id: string
  displayName: string
  healthScore: number
  category: OpportunityHealthCategory
  banner: HealthBanner
  /** Oldest first. */
  healthHistory: HealthHistoryPoint[]
  reasons: HealthReason[]
  blockers: BlockerItem[]
  competitors: Competitor[]
  /** Activity count per day, oldest first, always PAST_ACTIVITY_DAYS long. */
  pastActivity: number[]
  /** Newest first. */
  timeline: APITimelineItem[]
  highlights: OpportunityHighlight[]
}

/** The close-date banner, as HealthCloseDate/helpers.tsx picks it. `asOf` stands in for today. */
export function getHealthBannerKind(healthScore: number, closeDate: string, asOf: string): HealthBannerKind {
  if (closeDate < asOf) return HealthBannerKind.Missed
  if (healthScore <= LIKELY_TO_MISS_MAX_SCORE) return HealthBannerKind.LikelyToMiss
  return HealthBannerKind.OnTrack
}

/** Subtracts calendar months, clamping to the month's last day (31 March minus a month is 28 or 29 February). */
export function subtractMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 - months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return target.toISOString().slice(0, 10)
}

/** The first day a period includes (HealthDrawerContent/helpers.ts fromDate), or null for all time. */
export function getPeriodStart(period: HealthPeriod, asOf: string): string | null {
  switch (period) {
    case HealthPeriod.Week:
      return addDays(asOf, -DAYS_IN_WEEK)
    case HealthPeriod.Month:
      return subtractMonths(asOf, 1)
    case HealthPeriod.SixMonths:
      return subtractMonths(asOf, MONTHS_IN_HALF_YEAR)
    case HealthPeriod.All:
      return null
  }
}

export interface HealthChartPoint extends HealthHistoryPoint {
  change: HealthChangeIndicator
}

/**
 * The history points a period shows, each with its change from the point before it.
 * As in the app, the change is worked out within the period, so its first point counts as a rise.
 */
export function getHealthChartPoints(
  history: readonly HealthHistoryPoint[],
  period: HealthPeriod,
  asOf: string,
): HealthChartPoint[] {
  const start = getPeriodStart(period, asOf)
  const points = history.filter((point) => start === null || point.date >= start)
  return points.map((point, index) => ({ ...point, change: getChangeIndicator(point, points[index - 1]) }))
}

/** HealthDrawerContent.tsx getChangeIndicator. */
function getChangeIndicator(
  current: HealthHistoryPoint,
  previous: HealthHistoryPoint | undefined,
): HealthChangeIndicator {
  if (!previous || current.health_score > previous.health_score) return HealthChangeIndicator.Positive
  if (current.health_score < previous.health_score) return HealthChangeIndicator.Negative
  return HealthChangeIndicator.Neutral
}

/** ActivityChart.tsx: pad the front with zeros, or keep the most recent days. */
export function normalizePastActivity(values: readonly number[]): number[] {
  if (values.length >= PAST_ACTIVITY_DAYS) return values.slice(-PAST_ACTIVITY_DAYS)
  return [...Array<number>(PAST_ACTIVITY_DAYS - values.length).fill(0), ...values]
}

export interface ActivityGroup {
  title: string
  items: APITimelineItem[]
}

/**
 * Timeline entries grouped by month, keeping their order (ActivityDrawerContent/helpers.ts).
 * The app also has a "Recent" group for the last hour; a fixed sample date never has one.
 */
export function groupTimelineByMonth(items: readonly APITimelineItem[]): ActivityGroup[] {
  const groups: ActivityGroup[] = []
  for (const item of items) {
    const title = formatDate(item.date, 'monthYear')
    const group = groups.find((g) => g.title === title)
    if (group) group.items.push(item)
    else groups.push({ title, items: [item] })
  }
  return groups
}

export function getDocumentKind(documentId: string): DocumentKind {
  if (documentId.startsWith(EMAIL_PREFIX)) return DocumentKind.Email
  if (documentId.startsWith(FILE_PREFIX)) return DocumentKind.File
  return DocumentKind.Other
}

/** Sample file ids carry the file name after the prefix, e.g. file_quote.pdf -> quote.pdf. */
export function getFileName(documentId: string): string {
  return documentId.slice(FILE_PREFIX.length)
}

/** The kind of the first document picks a timeline entry's icon; no documents means a flag. */
export function getTimelineKind(item: APITimelineItem): DocumentKind {
  const first = item.document_ids[0]
  return first ? getDocumentKind(first) : DocumentKind.Other
}

export interface AvatarStack {
  names: string[]
  overflow: number
}

/** IndicatorsContent.tsx + AvatarsList.tsx: named competitors, the first MAX_AVATARS shown, then "+N". */
export function getAvatarStack(competitors: readonly Competitor[]): AvatarStack {
  const named = competitors.map((c) => c.company_name).filter((name): name is string => name !== null)
  return { names: named.slice(0, MAX_AVATARS), overflow: Math.max(0, named.length - MAX_AVATARS) }
}

/** Most initials an organisation avatar shows by default. */
const MAX_INITIALS = 2

/** Initials for an organisation avatar, e.g. "Coastline Safety Group" -> "CS" (or "C" with max 1). */
export function getInitials(name: string, max: number = MAX_INITIALS): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map((word) => word[0]!.toUpperCase())
    .join('')
}

/** Builds the widget's data for the given opportunities, in the order given. Throws on an unknown id. */
export function getIndicatorOpportunities(company: SampleCompany, ids: readonly string[]): IndicatorOpportunity[] {
  return ids.map((id) => {
    const opp = company.opportunities.find((o) => o.id === id)
    if (!opp) throw new Error(`Unknown sample opportunity "${id}" in the Indicators widget`)
    const healthScore = opp.health.health_score
    return {
      id: opp.id,
      displayName: opp.display_name,
      healthScore,
      category: getHealthCategory(healthScore),
      banner: {
        kind: getHealthBannerKind(healthScore, opp.expected_close_date, company.as_of),
        closeDate: opp.expected_close_date,
      },
      healthHistory: opp.health_history ?? [],
      reasons: opp.health.health_explanation?.reasons ?? [],
      blockers: opp.blockers ?? [],
      competitors: opp.competitors?.competitors ?? [],
      pastActivity: normalizePastActivity(opp.past_activity ?? []),
      timeline: opp.activity ?? [],
      highlights: opp.opportunity_highlights?.highlights ?? [],
    }
  })
}
