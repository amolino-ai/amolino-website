import { describe, expect, it } from 'vitest'
import { PipelinePatternCardKey } from './app-types.generated'
import {
  getGroupTotals,
  getPatternMatches,
  getPatternStats,
  getSalesCycleWindows,
  median,
  medianMember,
  PATTERN_GROUPS,
  type PipelineOpportunity,
  type SamplePipeline,
} from './pipeline-patterns'
import { getSamplePipelines } from './sample-pipelines'

const AS_OF = '2026-11-16'
const QUARTER = { label: 'Q4', start: '2026-10-01', end: '2026-12-31', previous_start: '2026-07-01' }
/** A 40-day cycle: recent activity is 10 days, and zombies start after 20. */
const PIPELINE: SamplePipeline = {
  id: 'p',
  name: 'P',
  average_sales_cycle_days: 40,
  won_deal_stakeholders: 3,
  last_week: {},
}
const CONTEXT = { pipeline: PIPELINE, quarter: QUARTER, asOf: AS_OF }

/** A deal in no pattern. */
const deal = (overrides: Partial<PipelineOpportunity> = {}): PipelineOpportunity => ({
  id: 'd',
  name: 'D',
  pipeline_id: 'p',
  value: 10_000,
  close_date: '2026-12-01',
  previous_close_dates: [],
  created_date: '2026-09-01',
  health_score: 0.9,
  earlier_health_score: 0.9,
  pushed_out: 0,
  last_outreach: '2026-11-14',
  recent_outreach_count: 2,
  last_reply: '2026-11-14',
  has_next_step: true,
  stakeholder_count: 3,
  assessed_meddpicc: ['metrics', 'economic_buyer', 'decision_criteria', 'champion', 'competition'],
  ...overrides,
})

const patternsOf = (overrides: Partial<PipelineOpportunity>) => {
  const matches = getPatternMatches([deal(overrides)], CONTEXT)
  return Object.values(PipelinePatternCardKey).filter((key) => matches[key].length > 0)
}

describe('pattern rules', () => {
  it('finds no pattern in a healthy deal', () => {
    expect(patternsOf({})).toEqual([])
  })

  it.each<[string, Partial<PipelineOpportunity>, string[]]>([
    ['stalled at 75% health', { health_score: 0.75, earlier_health_score: 0.7 }, ['stalled']],
    ['not stalled above 75%', { health_score: 0.76, earlier_health_score: 0.7 }, []],
    ['not stalled when health rose by 25 points', { health_score: 0.75, earlier_health_score: 0.5 }, []],
    ['not slipping after one push', { pushed_out: 1 }, []],
    ['slipping after two', { pushed_out: 2 }, ['slipping']],
    ['not a zombie at half a cycle', { last_outreach: '2026-10-27', recent_outreach_count: 0 }, []],
    ['a zombie a day later', { last_outreach: '2026-10-26', recent_outreach_count: 0 }, ['zombie']],
    ['not silent with a reply 10 days ago', { last_reply: '2026-11-06' }, []],
    ['silent with a reply 11 days ago', { last_reply: '2026-11-05' }, ['gone_silent']],
    ['pushed in from last quarter', { previous_close_dates: ['2026-09-30'] }, ['pushed_in']],
    ['not pushed in within the quarter', { previous_close_dates: ['2026-10-01'] }, []],
    ['past close date yesterday', { close_date: '2026-11-15' }, ['past_close_date']],
    ['not past close date today', { close_date: AS_OF }, []],
    ['missing close amount', { value: null }, ['missing_close_amount']],
    [
      'overdue, not missing an amount, once the date passes',
      { value: null, close_date: '2026-11-15' },
      ['past_close_date'],
    ],
    ['next step missing', { has_next_step: false }, ['next_step_missing']],
    ['thin stakeholder engagement', { stakeholder_count: 2 }, ['thin_stakeholder_engagement']],
  ])('%s', (_, overrides, expected) => {
    expect(patternsOf(overrides)).toEqual(expected)
  })
})

describe('getSalesCycleWindows', () => {
  it('uses a quarter and a half of the sales cycle, and never less than 15 days', () => {
    expect(getSalesCycleWindows(64)).toEqual({ recentActivityDays: 16, zombieDays: 32, nextStepRangeDays: 16 })
    expect(getSalesCycleWindows(5)).toEqual(getSalesCycleWindows(15))
  })
})

describe('medians', () => {
  it('averages the two middle values, or picks the lower one', () => {
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(medianMember([4, 1, 3, 2])).toBe(2)
    expect(median([])).toBeNull()
  })
})

describe('getPatternStats', () => {
  const statsFor = (deals: PipelineOpportunity[]) => getPatternStats(getPatternMatches(deals, CONTEXT), CONTEXT)

  it('sizes the overdue ranges to reach the oldest deal', () => {
    // 45 days is 7 weeks, so each range is 2 weeks.
    const stats = statsFor([deal({ close_date: '2026-10-02' }), deal({ close_date: '2026-11-10' })])
    expect(stats.past_close_date?.weeks_breakdown).toEqual([
      { date_range: '0W-2W', count: 1 },
      { date_range: '3W-4W', count: 0 },
      { date_range: '5W-6W', count: 0 },
      { date_range: '7W+', count: 1 },
    ])
  })

  it('counts a pushed in deal with no amount, but leaves it off the chart', () => {
    const previous_close_dates = ['2026-09-30']
    const stats = statsFor([deal({ previous_close_dates }), deal({ previous_close_dates, value: null })])
    expect(stats.pushed_in?.count).toBe(2)
    expect(stats.pushed_in?.cells.reduce((total, cell) => total + cell.opportunity_count, 0)).toBe(1)
  })

  it('fills in the stakeholder gaps between the smallest and the biggest', () => {
    const stats = statsFor([deal({ stakeholder_count: 2 }), deal({ stakeholder_count: 0 })])
    expect(stats.thin_stakeholder_engagement?.gap_breakdown).toEqual([
      { gap: -1, count: 1 },
      { gap: -2, count: 0 },
      { gap: -3, count: 1 },
    ])
  })
})

describe('getGroupTotals', () => {
  it('counts a deal in two of the group’s patterns once', () => {
    const matches = getPatternMatches([deal({ pushed_out: 2, previous_close_dates: ['2026-09-30'] })], CONTEXT)
    expect(getGroupTotals(PATTERN_GROUPS[0]!, matches)).toEqual({ totalValue: 10_000, count: 1, averageValue: 10_000 })
  })
})

describe('the sample pipelines', () => {
  it('fill every card in the first pipeline, and leave some empty in the second', async () => {
    const sample = await getSamplePipelines()
    const counts = sample.pipelines.map((pipeline) =>
      Object.values(
        getPatternMatches(sample.opportunities, { pipeline, quarter: sample.quarter, asOf: sample.as_of }),
      ).map((deals) => deals.length),
    )
    expect(Math.min(...counts[0]!)).toBeGreaterThanOrEqual(3)
    expect(counts[1]!.filter((count) => count === 0).length).toBeGreaterThanOrEqual(2)
  })
})
