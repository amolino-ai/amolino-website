import { beforeAll, describe, expect, it } from 'vitest'
import { loadYAML } from '../content/loaders'
import { HealthChangeIndicator, OpportunityHealthCategory, type APITimelineItem } from './app-types.generated'
import {
  DocumentKind,
  getAvatarStack,
  getFileName,
  getHealthBannerKind,
  getHealthChartPoints,
  getIndicatorOpportunities,
  getInitials,
  getPeriodStart,
  getTimelineKind,
  groupTimelineByMonth,
  HealthBannerKind,
  HealthPeriod,
  normalizePastActivity,
  PAST_ACTIVITY_DAYS,
  subtractMonths,
} from './opportunity-indicators'
import { parseSampleCompany, SAMPLE_COMPANY_FILE, type HealthHistoryPoint, type SampleCompany } from './sample-company'

const AS_OF = '2026-10-21'

describe('getHealthBannerKind', () => {
  it('says the close date was missed once it is before today, whatever the health', () => {
    expect(getHealthBannerKind(0.9, '2026-10-20', AS_OF)).toBe(HealthBannerKind.Missed)
  })

  it('counts a close date of today as still ahead', () => {
    expect(getHealthBannerKind(0.9, AS_OF, AS_OF)).toBe(HealthBannerKind.OnTrack)
  })

  it('says likely to miss at a health score of 0.5 or below, and on track above it', () => {
    expect(getHealthBannerKind(0.5, '2026-12-31', AS_OF)).toBe(HealthBannerKind.LikelyToMiss)
    expect(getHealthBannerKind(0.51, '2026-12-31', AS_OF)).toBe(HealthBannerKind.OnTrack)
  })
})

describe('getPeriodStart', () => {
  it.each([
    [HealthPeriod.Week, '2026-10-14'],
    [HealthPeriod.Month, '2026-09-21'],
    [HealthPeriod.SixMonths, '2026-04-21'],
    [HealthPeriod.All, null],
  ])('starts %s on %s', (period, expected) => {
    expect(getPeriodStart(period, AS_OF)).toBe(expected)
  })

  it('clamps to the end of a shorter month', () => {
    expect(subtractMonths('2026-03-31', 1)).toBe('2026-02-28')
    expect(subtractMonths('2026-01-15', 2)).toBe('2025-11-15')
  })
})

describe('getHealthChartPoints', () => {
  const history: HealthHistoryPoint[] = [
    { date: '2026-08-01', health_score: 0.6, description: 'a' },
    { date: '2026-09-25', health_score: 0.4, description: 'b' },
    { date: '2026-10-15', health_score: 0.4, description: 'c' },
    { date: '2026-10-20', health_score: 0.5, description: 'd' },
  ]

  it('keeps only the points in the period', () => {
    expect(getHealthChartPoints(history, HealthPeriod.Week, AS_OF).map((p) => p.description)).toEqual(['c', 'd'])
    expect(getHealthChartPoints(history, HealthPeriod.All, AS_OF)).toHaveLength(history.length)
  })

  it('marks each point up, down or flat against the point before it in the period', () => {
    expect(getHealthChartPoints(history, HealthPeriod.All, AS_OF).map((p) => p.change)).toEqual([
      HealthChangeIndicator.Positive,
      HealthChangeIndicator.Negative,
      HealthChangeIndicator.Neutral,
      HealthChangeIndicator.Positive,
    ])
    // Within the week, "c" has no earlier point, so it counts as a rise, as in the app.
    expect(getHealthChartPoints(history, HealthPeriod.Week, AS_OF)[0].change).toBe(HealthChangeIndicator.Positive)
  })
})

describe('normalizePastActivity', () => {
  it('pads a short series with zeros at the start', () => {
    const result = normalizePastActivity([3, 4])
    expect(result).toHaveLength(PAST_ACTIVITY_DAYS)
    expect(result.slice(-2)).toEqual([3, 4])
    expect(result[0]).toBe(0)
  })

  it('keeps the most recent days of a long series', () => {
    const long = Array.from({ length: PAST_ACTIVITY_DAYS + 5 }, (_, i) => i)
    expect(normalizePastActivity(long)[0]).toBe(5)
  })
})

describe('timeline helpers', () => {
  const item = (id: string, date: string, documentIds: string[] = []): APITimelineItem => ({
    id,
    date,
    summary: id,
    document_ids: documentIds,
  })

  it('groups entries by month and keeps their order', () => {
    const groups = groupTimelineByMonth([
      item('a', '2026-10-20T06:00:00Z'),
      item('b', '2026-10-02T06:00:00Z'),
      item('c', '2026-09-09T06:00:00Z'),
    ])
    expect(groups.map((g) => [g.title, g.items.map((i) => i.id)])).toEqual([
      ['October 2026', ['a', 'b']],
      ['September 2026', ['c']],
    ])
  })

  it('picks the icon from the first document, and a flag when there are none', () => {
    expect(getTimelineKind(item('a', AS_OF, ['email_x', 'file_y.pdf']))).toBe(DocumentKind.Email)
    expect(getTimelineKind(item('a', AS_OF, ['file_y.pdf']))).toBe(DocumentKind.File)
    expect(getTimelineKind(item('a', AS_OF))).toBe(DocumentKind.Other)
    expect(getFileName('file_core-yard-quote.pdf')).toBe('core-yard-quote.pdf')
  })
})

describe('getAvatarStack', () => {
  const competitor = (name: string | null) => ({ company_name: name })

  it('shows the first three named competitors and counts the rest', () => {
    const stack = getAvatarStack(['A', 'B', null, 'C', 'D', 'E'].map(competitor))
    expect(stack).toEqual({ names: ['A', 'B', 'C'], overflow: 2 })
  })

  it('has no overflow with three or fewer', () => {
    expect(getAvatarStack(['A'].map(competitor))).toEqual({ names: ['A'], overflow: 0 })
  })

  it('makes up to two initials', () => {
    expect(getInitials('Coastline Safety Group')).toBe('CS')
    expect(getInitials('Redline')).toBe('R')
    expect(getInitials('Coastline Safety Group', 1)).toBe('C')
  })
})

describe('getIndicatorOpportunities', () => {
  let company: SampleCompany

  beforeAll(async () => {
    company = parseSampleCompany(await loadYAML<unknown>(SAMPLE_COMPANY_FILE))
  })

  it('gives the three switcher opportunities the three different banners', () => {
    const [kestrel, saltbush, mulga] = getIndicatorOpportunities(company, [
      'kestrel-basin-storage-rollout',
      'saltbush-consumables-agreement',
      'mulga-springs-core-yard-fitout',
    ])
    expect([kestrel.banner.kind, saltbush.banner.kind, mulga.banner.kind]).toEqual([
      HealthBannerKind.OnTrack,
      HealthBannerKind.LikelyToMiss,
      HealthBannerKind.Missed,
    ])
    expect(kestrel.category).toBe(OpportunityHealthCategory.healthy)
    expect(mulga.category).toBe(OpportunityHealthCategory.critical)
  })

  it('throws on an unknown opportunity', () => {
    expect(() => getIndicatorOpportunities(company, ['nope'])).toThrow(/Unknown sample opportunity "nope"/)
  })
})
