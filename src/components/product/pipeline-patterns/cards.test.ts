import { PipelinePatternCardKey } from '@/lib/demo-data/app-types.generated'
import { getPipelinePatternsCopy } from '@/lib/demo-data/pipeline-patterns-copy'
import { getSamplePipelines } from '@/lib/demo-data/sample-pipelines'
import { describe, expect, it } from 'vitest'
import { ChartKind, getPipelineViews, type PatternCardData } from './cards'

async function getViews() {
  const [sample, copy] = await Promise.all([getSamplePipelines(), getPipelinePatternsCopy()])
  const [newBusiness, renewals] = getPipelineViews(sample, copy)
  return { newBusiness: newBusiness!, renewals: renewals! }
}

const ALL_PATTERNS = Object.values(PipelinePatternCardKey)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** How many deals a card's chart shows, for the charts that count deals. */
function countCharted({ chart }: PatternCardData): number | null {
  switch (chart.kind) {
    case ChartKind.Health:
      return sum(chart.levels.map((level) => level.count))
    case ChartKind.Bubbles:
      return sum(chart.rows.flatMap((row) => row.counts))
    default:
      return null
  }
}

describe('getPipelineViews', () => {
  it('fills every New business card, and leaves the three Renewals cards the articles call empty', async () => {
    const { newBusiness, renewals } = await getViews()
    expect(ALL_PATTERNS.filter((key) => newBusiness.cards[key].deals.length === 0)).toEqual([])
    expect(ALL_PATTERNS.filter((key) => renewals.cards[key].deals.length === 0)).toEqual([
      PipelinePatternCardKey.Stalled,
      PipelinePatternCardKey.GoneSilent,
      PipelinePatternCardKey.MissingCloseAmount,
    ])
  })

  it('shows as many deals on a chart as in the card', async () => {
    const { cards } = (await getViews()).newBusiness
    for (const key of [PipelinePatternCardKey.Slipping, PipelinePatternCardKey.PushedIn]) {
      expect(countCharted(cards[key])).toBe(cards[key].deals.length)
    }
  })

  it('ends each footer with the number of deals, and shows $0 when none has an amount', async () => {
    const { cards } = (await getViews()).newBusiness
    for (const key of ALL_PATTERNS) expect(cards[key].footer).toMatch(new RegExp(` / ${cards[key].deals.length}$`))
    expect(cards[PipelinePatternCardKey.MissingCloseAmount].footer).toBe('$0 / 3')
  })

  it('treats a fuller qualification and a smaller stakeholder gap as good news, and more friction as bad', async () => {
    const { cards } = (await getViews()).newBusiness
    const change = (key: PipelinePatternCardKey) => cards[key].metrics[0]!.change
    expect(change(PipelinePatternCardKey.HollowQualification)).toMatchObject({ isUp: true, isGood: true })
    expect(change(PipelinePatternCardKey.StakeholderEngagement)).toMatchObject({ isUp: true, isGood: true })
    expect(change(PipelinePatternCardKey.Stalled)).toMatchObject({ isUp: true, isGood: false })
  })

  it('counts a deal once in a group, however many of its patterns it follows', async () => {
    for (const { groups, cards } of Object.values(await getViews())) {
      for (const { totals, patterns } of groups) {
        const ids = patterns.flatMap((key) => cards[key].deals.map((deal) => deal.id))
        expect(totals.count).toBe(new Set(ids).size)
      }
    }
  })
})
