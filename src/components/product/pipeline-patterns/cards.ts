import {
  getHealthCategory,
  OpportunityHealthCategory,
  PipelinePatternCardKey,
  type PipelinePriorityGroupKey,
} from '@/lib/demo-data/app-types.generated'
import { fillTemplate } from '@/lib/demo-data/fill-template'
import { formatCurrency, formatCurrencyCompact, formatDate } from '@/lib/demo-data/format'
import {
  getGroupTotals,
  getPatternMatches,
  getPatternStats,
  MEDDPICC_FIELDS,
  PATTERN_GROUPS,
  type PatternGroupTotals,
  type PatternStats,
  type PipelineOpportunity,
  type PipelineQuarter,
  type SamplePipeline,
} from '@/lib/demo-data/pipeline-patterns'
import type { PipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import type { SamplePipelines } from '@/lib/demo-data/sample-pipelines'
import { CARD_TEXT, FRICTION_LABELS, MEDDPICC_LABELS, PUSH_LABELS } from './labels'

/** Turns each pattern's numbers into what its card shows, the way the app's <Pattern>Card.tsx components do. */

export interface CardChange {
  isUp: boolean
  /** Whether the change is good news, which makes it green instead of red. */
  isGood: boolean
  text: string
}

export interface CardMetric {
  label: string
  value: string
  change?: CardChange
}

export enum ChartKind {
  Bars = 'bars',
  Health = 'health',
  Line = 'line',
  Bubbles = 'bubbles',
  Radar = 'radar',
}

export enum BarFormat {
  Currency = 'currency',
  Count = 'count',
}

export interface BarsChartData {
  kind: ChartKind.Bars
  format: BarFormat
  bars: { label: string; value: number }[]
}
export interface HealthChartData {
  kind: ChartKind.Health
  levels: { category: OpportunityHealthCategory; count: number }[]
}
export interface LineChartData {
  kind: ChartKind.Line
  points: { day: number; value: number }[]
}
export interface BubblesChartData {
  kind: ChartKind.Bubbles
  columns: string[]
  /** From fewest to most pushes; `counts` has one entry per column. */
  rows: { label: string; counts: number[] }[]
}
export interface RadarChartData {
  kind: ChartKind.Radar
  fields: { label: string; percent: number }[]
}
export type PatternChartData = BarsChartData | HealthChartData | LineChartData | BubblesChartData | RadarChartData

export interface PatternDeal {
  id: string
  name: string
  reason: string
  health: OpportunityHealthCategory
  value: string | null
  closeDate: string
}

export interface PatternCardData {
  key: PipelinePatternCardKey
  metrics: CardMetric[]
  chart: PatternChartData
  /** "$448,000 / 7" */
  footer: string
  deals: PatternDeal[]
}

export interface PipelineView {
  id: string
  name: string
  quarterLabel: string
  groups: { key: PipelinePriorityGroupKey; totals: PatternGroupTotals; patterns: readonly PipelinePatternCardKey[] }[]
  cards: Record<PipelinePatternCardKey, PatternCardData>
}

const PERCENT = 100
const FRICTION_DIGITS = 2

const days = (value: number) => `${Math.round(value)}d`
const whole = (value: number) => String(Math.round(value))
const percent = (value: number) => `${Math.round(value * PERCENT)}%`
const friction = (value: number) => value.toFixed(FRICTION_DIGITS)
const orDash = (value: number | null | undefined, format: (value: number) => string) =>
  value === null || value === undefined ? '-' : format(value)

/** The "last week" badge, or none if there's nothing to compare with or nothing changed. */
function getChange(
  current: number | null | undefined,
  lastWeek: number | undefined,
  format: (value: number) => string,
  isUpGood = false,
): CardChange | undefined {
  if (current === null || current === undefined || lastWeek === undefined || current === lastWeek) return undefined
  const isUp = current > lastWeek
  return { isUp, isGood: isUp === isUpGood, text: format(Math.abs(current - lastWeek)) }
}

/** "0W-2W" -> "0-2W", and a one-week range such as "2W-2W" -> "2W". */
function tidyRange(range: string, unit: string): string {
  const [from, to] = range.split('-')
  if (!to) return range
  return from === to ? from : `${from!.replace(unit, '')}-${to}`
}

const weekBars = (breakdown: { date_range: string; count: number }[] = []): BarsChartData => ({
  kind: ChartKind.Bars,
  format: BarFormat.Count,
  bars: breakdown.map((item) => ({ label: tidyRange(item.date_range, 'W'), value: item.count })),
})

/** NextStepMissingChart.tsx: the first and last ranges arrive as one number. */
function nextStepLabel(range: string, index: number): string {
  if (range.includes('-')) return `${range}D`
  return index === 0 ? `0-${range}D` : `+${range}D`
}

function getBubbles(cells: PatternStats['pushed_in']['cells']): BubblesChartData {
  const label = (cell: (typeof cells)[number]) => {
    const from = formatCurrencyCompact(cell.min_value_bucket)
    return `${from}-${formatCurrencyCompact(cell.max_value_bucket ?? cell.min_value_bucket).replace('$', '')}`
  }
  const columns = [...new Set(cells.map(label))]
  return {
    kind: ChartKind.Bubbles,
    columns,
    rows: PUSH_LABELS.map((rowLabel, index) => ({
      label: rowLabel,
      counts: columns.map((column) =>
        cells
          .filter((cell) => cell.heat_map_count === index + 1 && label(cell) === column)
          .reduce((total, cell) => total + cell.opportunity_count, 0),
      ),
    })),
  }
}

type CardNumbers = Pick<PatternCardData, 'chart'> & {
  count: number
  total: number
  /** The values under the card's metric labels, in order. */
  values: { value: string; change?: CardChange }[]
}

function getCardNumbers(key: PipelinePatternCardKey, stats: PatternStats, pipeline: SamplePipeline): CardNumbers {
  const lastWeek = pipeline.last_week[key]
  switch (key) {
    case PipelinePatternCardKey.Stalled: {
      const data = stats.stalled
      const tiers = [data.deal_value_low_friction, data.deal_value_moderate_friction, data.deal_value_high_friction]
      return {
        count: data.stalled_count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.avg_friction_index, friction),
            change: getChange(data.avg_friction_index, lastWeek, friction),
          },
          { value: orDash(data.median_deal_value, formatCurrencyCompact) },
        ],
        chart: {
          kind: ChartKind.Bars,
          format: BarFormat.Currency,
          bars: FRICTION_LABELS.map((label, index) => ({ label, value: tiers[index]! })),
        },
      }
    }
    case PipelinePatternCardKey.Slipping: {
      const data = stats.slipping
      return {
        count: data.slipping_count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.median_deal_value, formatCurrencyCompact),
            change: getChange(data.median_deal_value, lastWeek, formatCurrencyCompact),
          },
        ],
        chart: {
          kind: ChartKind.Health,
          levels: [
            { category: OpportunityHealthCategory.healthy, count: data.count_healthy },
            { category: OpportunityHealthCategory.progressing, count: data.count_progressing },
            { category: OpportunityHealthCategory.atRisk, count: data.count_at_risk },
            { category: OpportunityHealthCategory.critical, count: data.count_critical },
          ],
        },
      }
    }
    case PipelinePatternCardKey.Zombie: {
      const data = stats.zombie
      return {
        count: data.zombie_count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.median_days_since_activity, days),
            change: getChange(data.median_days_since_activity, lastWeek, whole),
          },
          { value: orDash(data.median_deal_value, formatCurrency) },
        ],
        chart: {
          kind: ChartKind.Bars,
          format: BarFormat.Currency,
          bars: (data.days_breakdown ?? []).map((item) => ({
            label: tidyRange(item.date_range, 'D'),
            value: item.deal_value,
          })),
        },
      }
    }
    case PipelinePatternCardKey.GoneSilent: {
      const data = stats.gone_silent
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.avg_days_since_last_response, days),
            change: getChange(data.avg_days_since_last_response, lastWeek, whole),
          },
          { value: orDash(data.median_deal_value, formatCurrencyCompact) },
        ],
        chart: {
          kind: ChartKind.Line,
          points: (data.days_breakdown ?? []).map((item) => ({
            day: item.days_since_last_response,
            value: item.deal_value,
          })),
        },
      }
    }
    case PipelinePatternCardKey.PushedIn: {
      const data = stats.pushed_in
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.median_push_rate, (value) => `${whole(value)}x`),
            change: getChange(data.median_push_rate, lastWeek, whole),
          },
          { value: orDash(data.median_deal_value, formatCurrencyCompact) },
        ],
        chart: getBubbles(data.cells),
      }
    }
    case PipelinePatternCardKey.PastCloseDate: {
      const data = stats.past_close_date
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          { value: whole(data.count), change: getChange(data.count, lastWeek, whole) },
          { value: orDash(data.median_deal_value, formatCurrencyCompact) },
        ],
        chart: weekBars(data.weeks_breakdown),
      }
    }
    case PipelinePatternCardKey.MissingCloseAmount: {
      const data = stats.missing_close_amount
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.avg_days_in_pipeline, days),
            change: getChange(data.avg_days_in_pipeline, lastWeek, whole),
          },
          { value: orDash(data.median_days_to_close, days) },
        ],
        chart: weekBars(data.weeks_breakdown),
      }
    }
    case PipelinePatternCardKey.HollowQualification: {
      const data = stats.hollow_qualification
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: percent(data.avg_completion_rate),
            change: getChange(data.avg_completion_rate, lastWeek, percent, true),
          },
          { value: orDash(data.median_deal_value, formatCurrencyCompact) },
        ],
        chart: {
          kind: ChartKind.Radar,
          fields: MEDDPICC_FIELDS.map((field) => ({
            label: MEDDPICC_LABELS[field],
            percent: data.field_completion[field],
          })),
        },
      }
    }
    case PipelinePatternCardKey.NextStepMissing: {
      const data = stats.next_step_missing
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.max_days_since_next_step, days),
            change: getChange(data.max_days_since_next_step, lastWeek, whole),
          },
          { value: orDash(data.median_age_days, days) },
        ],
        chart: {
          kind: ChartKind.Bars,
          format: BarFormat.Currency,
          bars: (data.days_breakdown ?? []).map((item, index) => ({
            label: nextStepLabel(item.date_range, index),
            value: item.deal_value,
          })),
        },
      }
    }
    case PipelinePatternCardKey.StakeholderEngagement: {
      const data = stats.thin_stakeholder_engagement
      return {
        count: data.count,
        total: data.total_deal_value,
        values: [
          {
            value: orDash(data.avg_stakeholder_gap, whole),
            change: getChange(data.avg_stakeholder_gap, lastWeek, whole, true),
          },
          { value: orDash(data.median_stakeholders, whole) },
        ],
        chart: {
          kind: ChartKind.Bars,
          format: BarFormat.Count,
          bars: [...(data.gap_breakdown ?? [])]
            .sort((a, b) => a.gap - b.gap)
            .map((item) => ({ label: String(item.gap), value: item.count })),
        },
      }
    }
  }
}

/** Why a deal is in the pattern, from the template in pipeline-patterns.yaml. */
function getReason(
  key: PipelinePatternCardKey,
  deal: PipelineOpportunity,
  pipeline: SamplePipeline,
  quarter: PipelineQuarter,
  copy: PipelinePatternsCopy,
): string {
  const date = (value: string) => formatDate(value, 'monthDay')
  const lastActivity = deal.last_outreach > deal.last_reply ? deal.last_outreach : deal.last_reply
  const lastQuarterDate = [...deal.previous_close_dates]
    .reverse()
    .find((value) => value >= quarter.previous_start && value < quarter.start)

  const values: Record<PipelinePatternCardKey, Record<string, string | number>> = {
    [PipelinePatternCardKey.Stalled]: {
      count: deal.recent_outreach_count,
      health: getHealthCategory(deal.health_score),
    },
    [PipelinePatternCardKey.Slipping]: { count: deal.pushed_out },
    [PipelinePatternCardKey.Zombie]: { date: date(deal.last_outreach) },
    [PipelinePatternCardKey.GoneSilent]: { date: date(deal.last_reply), outreach: date(deal.last_outreach) },
    [PipelinePatternCardKey.PushedIn]: { date: date(lastQuarterDate ?? deal.close_date) },
    [PipelinePatternCardKey.PastCloseDate]: { date: date(deal.close_date) },
    [PipelinePatternCardKey.MissingCloseAmount]: { date: date(deal.close_date) },
    [PipelinePatternCardKey.HollowQualification]: {
      count: deal.assessed_meddpicc.length,
      total: MEDDPICC_FIELDS.length,
    },
    [PipelinePatternCardKey.NextStepMissing]: { date: date(lastActivity) },
    [PipelinePatternCardKey.StakeholderEngagement]: {
      count: deal.stakeholder_count,
      median: pipeline.won_deal_stakeholders,
    },
  }
  return fillTemplate(copy.reasons[key], values[key])
}

/** Every sample pipeline, with its groups and cards ready to draw. */
export function getPipelineViews(sample: SamplePipelines, copy: PipelinePatternsCopy): PipelineView[] {
  return sample.pipelines.map((pipeline) => {
    const context = { pipeline, quarter: sample.quarter, asOf: sample.as_of }
    const matches = getPatternMatches(sample.opportunities, context)
    const stats = getPatternStats(matches, context)

    const getCard = (key: PipelinePatternCardKey): PatternCardData => {
      const { values, chart, count, total } = getCardNumbers(key, stats, pipeline)
      return {
        key,
        metrics: CARD_TEXT[key].metrics.map((label, index) => ({ label, ...values[index]! })),
        chart,
        footer: `${formatCurrency(total)} / ${count}`,
        deals: matches[key].map((deal) => ({
          id: deal.id,
          name: deal.name,
          reason: getReason(key, deal, pipeline, sample.quarter, copy),
          health: getHealthCategory(deal.health_score),
          value: deal.value === null ? null : formatCurrency(deal.value),
          closeDate: formatDate(deal.close_date, 'mediumDate'),
        })),
      }
    }

    return {
      id: pipeline.id,
      name: pipeline.name,
      quarterLabel: sample.quarter.label,
      groups: PATTERN_GROUPS.map((group) => ({ ...group, totals: getGroupTotals(group, matches) })),
      cards: Object.fromEntries(
        Object.values(PipelinePatternCardKey).map((key) => [key, getCard(key)]),
      ) as PipelineView['cards'],
    }
  })
}
