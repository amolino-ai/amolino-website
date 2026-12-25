import {
  getHealthCategory,
  OpportunityHealthCategory,
  PipelinePatternCardKey,
  PipelinePriorityGroupKey,
  type GoneSilentOpportunityStats,
  type HollowQualificationStats,
  type MEDDPICCFieldKey,
  type NextStepMissingOpportunityStats,
  type PushedInCell,
  type PushedInStats,
  type SlippingOpportunityStats,
  type StalledOpportunityStats,
  type StatsByPatternResponseDTO,
  type ThinStakeholderEngagementStats,
  type ZombieOpportunityStats,
} from './app-types.generated'
import { toDate } from './format'

/**
 * The app's rules for pipeline patterns, applied to the sample pipelines. Mirrors the get_*_stats queries in the
 * app's project_repo.py and returns the same response type as its API. Dates are measured from the sample's as_of.
 */

/** An open deal in content/demo-data/sample-pipelines.yaml. */
export interface PipelineOpportunity {
  id: string
  name: string
  pipeline_id: string
  /** Null when the CRM has no amount. */
  value: number | null
  close_date: string
  previous_close_dates: string[]
  created_date: string
  health_score: number
  /** Health when the recent activity window started. */
  earlier_health_score: number
  /** How many times Amolino's close date has moved later on new evidence. */
  pushed_out: number
  last_outreach: string
  recent_outreach_count: number
  last_reply: string
  has_next_step: boolean
  stakeholder_count: number
  assessed_meddpicc: MEDDPICCFieldKey[]
}

/** Each card's first number a week ago. A missing one means there is nothing to compare with, so no badge. */
export type LastWeekValues = Partial<Record<PipelinePatternCardKey, number>>

export interface SamplePipeline {
  id: string
  name: string
  average_sales_cycle_days: number
  won_deal_stakeholders: number
  last_week: LastWeekValues
}

export interface PipelineQuarter {
  label: string
  start: string
  end: string
  previous_start: string
}

export interface PatternGroupConfig {
  key: PipelinePriorityGroupKey
  patterns: readonly PipelinePatternCardKey[]
}

/** The page's groups and the order of their cards: priorityGroupConfigs in PipelinePatternsAccordion.tsx. */
export const PATTERN_GROUPS: readonly PatternGroupConfig[] = [
  {
    key: PipelinePriorityGroupKey.Decaying,
    patterns: [
      PipelinePatternCardKey.Stalled,
      PipelinePatternCardKey.Slipping,
      PipelinePatternCardKey.Zombie,
      PipelinePatternCardKey.GoneSilent,
      PipelinePatternCardKey.PushedIn,
    ],
  },
  {
    key: PipelinePriorityGroupKey.BadCrmHygiene,
    patterns: [PipelinePatternCardKey.PastCloseDate, PipelinePatternCardKey.MissingCloseAmount],
  },
  {
    key: PipelinePriorityGroupKey.ExecutionRisk,
    patterns: [
      PipelinePatternCardKey.HollowQualification,
      PipelinePatternCardKey.NextStepMissing,
      PipelinePatternCardKey.StakeholderEngagement,
    ],
  },
]

/** The app never uses a sales cycle shorter than this (DEFAULT_SALES_CYCLE_DAYS). */
export const MIN_SALES_CYCLE_DAYS = 15
const ACTIVITY_WINDOW_DIVIDER = 4
const ZOMBIE_DIVIDER = 2
const STALLED_HEALTH_MAX = 0.75
const HEALTH_RISE_THRESHOLD = 0.25
const SLIPPING_PUSHED_OUT_THRESHOLD = 2
const CHART_BUCKETS = 4
const FRICTION_TIERS = 3
const PUSH_TIERS = 3
const VALUE_BUCKETS = 3
export const GONE_SILENT_CHART_DAYS = 30
const DAYS_PER_WEEK = 7
const MS_PER_DAY = 86_400_000
const PERCENT = 100

/**
 * Two numbers the app hasn't settled on yet, so help articles must not quote them: how few of the 8 MEDDPICC fields
 * make a deal's qualification hollow, and the deal value the friction index is measured against.
 */
const HOLLOW_MAX_ASSESSED_FIELDS = 4
const FRICTION_VALUE_UNIT = 1_000

export const MEDDPICC_FIELDS = [
  'metrics',
  'economic_buyer',
  'decision_criteria',
  'decision_process',
  'paper_process',
  'identify_pain',
  'champion',
  'competition',
] as const satisfies readonly MEDDPICCFieldKey[]

/** The time limits that come from a pipeline's average sales cycle, in days. */
export interface SalesCycleWindows {
  /** Stalled and Gone silent look for activity this far back. */
  recentActivityDays: number
  /** A deal with no activity for longer than this is a zombie. */
  zombieDays: number
  /** The width of each range on the Next step missing chart. */
  nextStepRangeDays: number
}

export function getSalesCycleWindows(averageSalesCycleDays: number): SalesCycleWindows {
  const cycle = Math.max(averageSalesCycleDays, MIN_SALES_CYCLE_DAYS)
  return {
    recentActivityDays: cycle / ACTIVITY_WINDOW_DIVIDER,
    zombieDays: cycle / ZOMBIE_DIVIDER,
    nextStepRangeDays: Math.ceil(cycle / ACTIVITY_WINDOW_DIVIDER),
  }
}

/** Whole days from one date to a later one. Negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.floor((toDate(to).getTime() - toDate(from).getTime()) / MS_PER_DAY)
}

const latest = (a: string, b: string) => (a > b ? a : b)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const average = (values: number[]) => (values.length ? sum(values) / values.length : null)

/** The middle value, halfway between the two middle ones if needed (PERCENTILE_CONT). */
export function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = (sorted.length - 1) / 2
  return (sorted[Math.floor(middle)]! + sorted[Math.ceil(middle)]!) / 2
}

/** The middle value that is really in the list (PERCENTILE_DISC). */
export function medianMember(values: number[]): number | null {
  if (!values.length) return null
  return [...values].sort((a, b) => a - b)[Math.ceil(values.length / 2) - 1]!
}

const totalValue = (deals: PipelineOpportunity[]) => sum(deals.map((deal) => deal.value ?? 0))
const knownValues = (deals: PipelineOpportunity[]) => deals.flatMap((deal) => (deal.value === null ? [] : [deal.value]))

interface PatternContext {
  pipeline: SamplePipeline
  quarter: PipelineQuarter
  asOf: string
}

export const daysSinceOutreach = (deal: PipelineOpportunity, asOf: string) => daysBetween(deal.last_outreach, asOf)
export const daysSinceReply = (deal: PipelineOpportunity, asOf: string) => daysBetween(deal.last_reply, asOf)
/** Days without a next step are counted from the last activity in either direction. */
export const daysWithoutNextStep = (deal: PipelineOpportunity, asOf: string) =>
  daysBetween(latest(deal.last_outreach, deal.last_reply), asOf)
export const stakeholderGap = (deal: PipelineOpportunity, pipeline: SamplePipeline) =>
  deal.stakeholder_count - pipeline.won_deal_stakeholders

function matchesPattern(
  key: PipelinePatternCardKey,
  deal: PipelineOpportunity,
  { pipeline, quarter, asOf }: PatternContext,
): boolean {
  const windows = getSalesCycleWindows(pipeline.average_sales_cycle_days)
  const hasRecentOutreach = daysSinceOutreach(deal, asOf) <= windows.recentActivityDays

  switch (key) {
    case PipelinePatternCardKey.Stalled:
      return (
        deal.health_score <= STALLED_HEALTH_MAX &&
        hasRecentOutreach &&
        deal.health_score - deal.earlier_health_score < HEALTH_RISE_THRESHOLD
      )
    case PipelinePatternCardKey.Slipping:
      return deal.pushed_out >= SLIPPING_PUSHED_OUT_THRESHOLD
    case PipelinePatternCardKey.Zombie:
      return daysSinceOutreach(deal, asOf) > windows.zombieDays
    case PipelinePatternCardKey.GoneSilent:
      return hasRecentOutreach && daysSinceReply(deal, asOf) > windows.recentActivityDays
    case PipelinePatternCardKey.PushedIn:
      return deal.previous_close_dates.some((date) => date >= quarter.previous_start && date < quarter.start)
    case PipelinePatternCardKey.PastCloseDate:
      return deal.close_date < asOf
    case PipelinePatternCardKey.MissingCloseAmount:
      return deal.value === null && deal.close_date >= asOf
    case PipelinePatternCardKey.HollowQualification:
      return deal.assessed_meddpicc.length <= HOLLOW_MAX_ASSESSED_FIELDS
    case PipelinePatternCardKey.NextStepMissing:
      return !deal.has_next_step
    case PipelinePatternCardKey.StakeholderEngagement:
      return stakeholderGap(deal, pipeline) < 0
  }
}

export type PatternMatches = Record<PipelinePatternCardKey, PipelineOpportunity[]>

/** The pipeline's deals in each pattern. A deal can be in several. */
export function getPatternMatches(deals: PipelineOpportunity[], context: PatternContext): PatternMatches {
  const inPipeline = deals.filter((deal) => deal.pipeline_id === context.pipeline.id)
  const keys = Object.values(PipelinePatternCardKey)
  return Object.fromEntries(
    keys.map((key) => [key, inPipeline.filter((deal) => matchesPattern(key, deal, context))]),
  ) as PatternMatches
}

/** Which of 4 equal ranges, each `width` wide, a value is in. The last one is open-ended. */
const bucketIndex = (value: number, width: number) =>
  Math.min(Math.max(Math.ceil(value / width) - 1, 0), CHART_BUCKETS - 1)

/** 4 ranges sized to reach the largest value, labelled as the API does, e.g. "0W-2W", "3W-4W", "5W-6W", "7W+". */
function getRanges(values: number[], unit: string) {
  const width = Math.max(1, Math.ceil(Math.max(0, ...values) / CHART_BUCKETS))
  const labels = Array.from({ length: CHART_BUCKETS }, (_, index) => {
    const from = index === 0 ? 0 : width * index + 1
    return index === CHART_BUCKETS - 1 ? `${from}${unit}+` : `${from}${unit}-${width * (index + 1)}${unit}`
  })
  return { width, labels }
}

function getWeekBreakdown(weeks: number[]) {
  const { width, labels } = getRanges(weeks, 'W')
  return labels.map((date_range, index) => ({
    date_range,
    count: weeks.filter((week) => bucketIndex(week, width) === index).length,
  }))
}

/** Activity per unit of deal value: how much work a deal takes for what it's worth. */
export function getFriction(deal: PipelineOpportunity): number | null {
  return deal.value ? (deal.recent_outreach_count / deal.value) * FRICTION_VALUE_UNIT : null
}

function getStalledStats(deals: PipelineOpportunity[]): StalledOpportunityStats {
  const ranked = deals
    .flatMap((deal) => {
      const friction = getFriction(deal)
      return friction === null ? [] : [{ friction, value: deal.value ?? 0 }]
    })
    .sort((a, b) => a.friction - b.friction)
  // Three groups as equal in size as possible, with any extra deals in the first ones (NTILE).
  const base = Math.floor(ranked.length / FRICTION_TIERS)
  const extra = ranked.length % FRICTION_TIERS
  const tierValue = (tier: number) => {
    const start = tier * base + Math.min(tier, extra)
    return sum(ranked.slice(start, start + base + (tier < extra ? 1 : 0)).map((item) => item.value))
  }
  return {
    stalled_count: deals.length,
    total_deal_value: totalValue(deals),
    avg_friction_index: average(ranked.map((item) => item.friction)),
    deal_value_low_friction: tierValue(0),
    deal_value_moderate_friction: tierValue(1),
    deal_value_high_friction: tierValue(2),
    median_deal_value: median(knownValues(deals)),
  }
}

function getSlippingStats(deals: PipelineOpportunity[]): SlippingOpportunityStats {
  const inCategory = (category: OpportunityHealthCategory) =>
    deals.filter((deal) => getHealthCategory(deal.health_score) === category).length
  return {
    slipping_count: deals.length,
    total_deal_value: totalValue(deals),
    median_deal_value: median(knownValues(deals)),
    count_critical: inCategory(OpportunityHealthCategory.critical),
    count_at_risk: inCategory(OpportunityHealthCategory.atRisk),
    count_progressing: inCategory(OpportunityHealthCategory.progressing),
    count_healthy: inCategory(OpportunityHealthCategory.healthy),
  }
}

function getZombieStats(deals: PipelineOpportunity[], asOf: string): ZombieOpportunityStats {
  const days = deals.map((deal) => daysSinceOutreach(deal, asOf))
  const { width, labels } = getRanges(days, 'D')
  const values = knownValues(deals)
  return {
    zombie_count: deals.length,
    total_deal_value: totalValue(deals),
    minimum_deal_value: values.length ? Math.min(...values) : null,
    median_deal_value: median(values),
    median_days_since_activity: medianMember(days),
    days_breakdown: labels.map((date_range, index) => ({
      date_range,
      deal_value: totalValue(deals.filter((_, i) => bucketIndex(days[i]!, width) === index)),
    })),
  }
}

function getGoneSilentStats(deals: PipelineOpportunity[], asOf: string): GoneSilentOpportunityStats {
  const averageDays = average(deals.map((deal) => daysSinceReply(deal, asOf)))
  return {
    count: deals.length,
    total_deal_value: totalValue(deals),
    median_deal_value: median(knownValues(deals)),
    avg_days_since_last_response: averageDays === null ? null : Math.round(averageDays),
    // Deals whose last reply is older than the chart are in the totals but not on the chart, as in the app.
    days_breakdown: Array.from({ length: GONE_SILENT_CHART_DAYS }, (_, index) => ({
      days_since_last_response: index + 1,
      deal_value: totalValue(deals.filter((deal) => daysSinceReply(deal, asOf) === index + 1)),
    })),
  }
}

function getPushedInCells(deals: PipelineOpportunity[]): PushedInCell[] {
  // Deals with no amount have no place on the chart, though the card counts them.
  const priced = deals.filter((deal) => deal.value)
  if (!priced.length) return []
  const values = knownValues(priced)
  const lowest = Math.min(...values)
  const highest = Math.max(...values)
  const width = (highest - lowest) / VALUE_BUCKETS

  return Array.from({ length: PUSH_TIERS }, (_, tier) => tier + 1).flatMap((pushes) =>
    Array.from({ length: VALUE_BUCKETS }, (_, bucket) => {
      const isLast = bucket === VALUE_BUCKETS - 1
      const from = lowest + bucket * width
      const to = isLast ? highest : from + width
      return {
        heat_map_count: pushes,
        min_value_bucket: from,
        max_value_bucket: to,
        opportunity_count: priced.filter((deal) => {
          const value = deal.value ?? 0
          const inTier = Math.min(Math.max(deal.previous_close_dates.length, 1), PUSH_TIERS) === pushes
          return inTier && value >= from && (isLast || value < to)
        }).length,
      }
    }),
  )
}

function getPushedInStats(deals: PipelineOpportunity[]): PushedInStats {
  return {
    count: deals.length,
    total_deal_value: totalValue(deals),
    median_push_rate: medianMember(deals.map((deal) => deal.previous_close_dates.length)),
    prev_median_push_rate: null,
    median_deal_value: median(deals.map((deal) => deal.value ?? 0)),
    cells: getPushedInCells(deals),
  }
}

function getHollowStats(deals: PipelineOpportunity[]): HollowQualificationStats {
  const share = (field: MEDDPICCFieldKey) =>
    deals.length ? (deals.filter((deal) => deal.assessed_meddpicc.includes(field)).length / deals.length) * PERCENT : 0
  return {
    count: deals.length,
    total_deal_value: totalValue(deals),
    median_deal_value: median(knownValues(deals)),
    avg_completion_rate: average(deals.map((deal) => deal.assessed_meddpicc.length / MEDDPICC_FIELDS.length)) ?? 0,
    field_completion: Object.fromEntries(MEDDPICC_FIELDS.map((field) => [field, share(field)])) as Record<
      MEDDPICCFieldKey,
      number
    >,
  }
}

function getNextStepStats(
  deals: PipelineOpportunity[],
  { pipeline, asOf }: PatternContext,
): NextStepMissingOpportunityStats {
  const days = deals.map((deal) => daysWithoutNextStep(deal, asOf))
  const width = getSalesCycleWindows(pipeline.average_sales_cycle_days).nextStepRangeDays
  // The API sends the first and last ranges as one number; the chart adds the "0-" and "+".
  const labels = [`${width}`, `${width + 1}-${width * 2}`, `${width * 2 + 1}-${width * 3}`, `${width * 3}`]
  return {
    count: deals.length,
    total_deal_value: totalValue(deals),
    max_days_since_next_step: days.length ? Math.max(...days) : null,
    median_age_days: medianMember(deals.map((deal) => daysBetween(deal.created_date, asOf))),
    days_breakdown: labels.map((date_range, index) => {
      const inRange = deals.filter((_, i) => bucketIndex(days[i]!, width) === index)
      return { date_range, count: inRange.length, deal_value: totalValue(inRange) }
    }),
  }
}

function getStakeholderStats(deals: PipelineOpportunity[], pipeline: SamplePipeline): ThinStakeholderEngagementStats {
  const gaps = deals.map((deal) => stakeholderGap(deal, pipeline))
  const averageGap = average(gaps)
  return {
    count: deals.length,
    total_deal_value: totalValue(deals),
    median_stakeholders: pipeline.won_deal_stakeholders,
    avg_stakeholder_gap: averageGap === null ? null : Math.round(averageGap),
    // One entry per gap from -1 down to the biggest, including empty ones.
    gap_breakdown: Array.from({ length: Math.max(0, ...gaps.map(Math.abs)) }, (_, index) => ({
      gap: -(index + 1),
      count: gaps.filter((gap) => gap === -(index + 1)).length,
    })),
  }
}

/** The API's response with every pattern present. */
export type PatternStats = { [Key in keyof StatsByPatternResponseDTO]-?: NonNullable<StatsByPatternResponseDTO[Key]> }

/** Every card's numbers, in the shape the app's API returns them. */
export function getPatternStats(matches: PatternMatches, context: PatternContext): PatternStats {
  const { pipeline, asOf } = context
  const overdue = matches[PipelinePatternCardKey.PastCloseDate]
  const missing = matches[PipelinePatternCardKey.MissingCloseAmount]
  const weeks = (days: number) => Math.ceil(days / DAYS_PER_WEEK)
  return {
    stalled: getStalledStats(matches[PipelinePatternCardKey.Stalled]),
    slipping: getSlippingStats(matches[PipelinePatternCardKey.Slipping]),
    zombie: getZombieStats(matches[PipelinePatternCardKey.Zombie], asOf),
    gone_silent: getGoneSilentStats(matches[PipelinePatternCardKey.GoneSilent], asOf),
    pushed_in: getPushedInStats(matches[PipelinePatternCardKey.PushedIn]),
    past_close_date: {
      count: overdue.length,
      total_deal_value: totalValue(overdue),
      median_deal_value: median(knownValues(overdue)),
      weeks_breakdown: getWeekBreakdown(overdue.map((deal) => weeks(daysBetween(deal.close_date, asOf)))),
    },
    missing_close_amount: {
      count: missing.length,
      total_deal_value: totalValue(missing),
      avg_days_in_pipeline: average(missing.map((deal) => daysBetween(deal.created_date, asOf))),
      median_days_to_close: median(missing.map((deal) => daysBetween(asOf, deal.close_date))),
      weeks_breakdown: getWeekBreakdown(missing.map((deal) => weeks(daysBetween(asOf, deal.close_date)))),
    },
    hollow_qualification: getHollowStats(matches[PipelinePatternCardKey.HollowQualification]),
    next_step_missing: getNextStepStats(matches[PipelinePatternCardKey.NextStepMissing], context),
    thin_stakeholder_engagement: getStakeholderStats(matches[PipelinePatternCardKey.StakeholderEngagement], pipeline),
  }
}

export interface PatternGroupTotals {
  totalValue: number
  count: number
  averageValue: number
}

/** A group's totals. A deal in several of the group's patterns counts once. */
export function getGroupTotals(group: PatternGroupConfig, matches: PatternMatches): PatternGroupTotals {
  const deals = [...new Set(group.patterns.flatMap((key) => matches[key]))]
  const total = totalValue(deals)
  return { totalValue: total, count: deals.length, averageValue: deals.length ? total / deals.length : 0 }
}
