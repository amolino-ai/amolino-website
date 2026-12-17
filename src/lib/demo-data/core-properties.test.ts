/** Checks the Core properties widget's data against the app's Close date history rules. */
import { beforeAll, describe, expect, it } from 'vitest'
import {
  CloseDateDirection,
  DataSource,
  getCloseDateChartDomain,
  getCloseDateRevisions,
  getCloseDateStats,
  getCorePropertiesOpportunities,
  getNetSlip,
  type CloseDateChange,
} from './core-properties'
import { daysBetween } from './forecast-derive'
import { getSampleCompany, type SampleCompany } from './sample-company'

const change = (changedAt: string, closeDate: string): CloseDateChange => ({ changedAt, closeDate, reason: null })

const HISTORY = [
  change('2026-04-01', '2026-07-31'),
  change('2026-05-20', '2026-08-28'),
  change('2026-06-10', '2026-08-14'),
]

let company: SampleCompany

beforeAll(async () => {
  company = await getSampleCompany()
})

describe('core properties sample data', () => {
  it('builds both tabs for each sample deal, ending each history at the tab\u2019s close date', () => {
    const [kestrel] = getCorePropertiesOpportunities(company, ['kestrel-basin-storage-rollout'])
    // Amolino found an earlier date than the one the rep entered.
    expect(kestrel!.sources[DataSource.Amolino].closeDate).toBe('2026-11-28')
    expect(kestrel!.sources[DataSource.CRM].closeDate).toBe('2026-12-31')
    for (const source of Object.values(kestrel!.sources)) {
      expect(source.closeDateHistory.at(-1)!.closeDate).toBe(source.closeDate)
    }
    expect(kestrel!.createdDate).toBe('2026-03-30')
  })

  it('rejects a deal without CRM values or a history', () => {
    expect(() => getCorePropertiesOpportunities(company, ['marlin-head-racking-fitout'])).toThrow(/needs crm_fields/)
    expect(() => getCorePropertiesOpportunities(company, ['no-such-deal'])).toThrow(/Unknown sample opportunity/)
  })
})

describe('close date history', () => {
  it('counts days between dates across month ends', () => {
    expect(daysBetween('2026-11-28', '2026-12-31')).toBe(33)
    expect(daysBetween('2026-12-31', '2026-11-30')).toBe(-31)
  })

  it('marks the first date as initial, then each change pushed out or pulled in', () => {
    const revisions = getCloseDateRevisions(HISTORY)
    expect(revisions.map((r) => r.direction)).toEqual([
      CloseDateDirection.Initial,
      CloseDateDirection.PushedOut,
      CloseDateDirection.PulledIn,
    ])
    expect(revisions.map((r) => r.daysDifference)).toEqual([null, 28, -14])
    expect(revisions[1]!.previousCloseDate).toBe('2026-07-31')
  })

  it('gives the original and current dates, the net slip and the number of revisions', () => {
    expect(getCloseDateStats(HISTORY)).toEqual({
      originalClose: '2026-07-31',
      currentClose: '2026-08-14',
      netSlipDays: 14,
      revisions: 2,
    })
    expect(getCloseDateStats([HISTORY[0]!]).revisions).toBe(0)
  })

  it('shows a slip of under 30 days in days, and longer ones in months rounded to the nearest half', () => {
    expect(getNetSlip(0)).toEqual({ unit: 'days', amount: 0 })
    expect(getNetSlip(29)).toEqual({ unit: 'days', amount: 29 })
    expect(getNetSlip(-12)).toEqual({ unit: 'days', amount: -12 })
    expect(getNetSlip(30)).toEqual({ unit: 'months', amount: 1 })
    expect(getNetSlip(61)).toEqual({ unit: 'months', amount: 2 })
    expect(getNetSlip(-46)).toEqual({ unit: 'months', amount: -1.5 })
  })

  it('stretches the chart to the creation date and today', () => {
    expect(getCloseDateChartDomain(HISTORY, '2026-03-15', '2026-10-21')).toEqual({
      updated: ['2026-03-15', '2026-10-21'],
      closeDate: ['2026-03-15', '2026-10-21'],
    })
  })
})
