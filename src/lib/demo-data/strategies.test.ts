import { beforeAll, describe, expect, it } from 'vitest'
import { loadYAML } from '../content/loaders'
import { GenerationStageValue } from './app-types.generated'
import { parseSampleCompany, SAMPLE_COMPANY_FILE, type SampleCompany } from './sample-company'
import { parseSampleStrategies, SAMPLE_STRATEGIES_FILE } from './sample-strategies'
import {
  BUILD_SECONDS,
  BUILD_STAGES,
  formatDaysAgo,
  getBuildProgress,
  getStrategiesView,
  getStrategyActions,
  parseLinkedText,
  TextKind,
  type SampleStrategies,
} from './strategies'

let company: SampleCompany
let sample: SampleStrategies

beforeAll(async () => {
  company = parseSampleCompany(await loadYAML<unknown>(SAMPLE_COMPANY_FILE))
  sample = parseSampleStrategies(await loadYAML<unknown>(SAMPLE_STRATEGIES_FILE))
})

describe('parseLinkedText', () => {
  it('splits text into plain words, people and won deals', () => {
    expect(parseLinkedText('Ask [Mark](amolino://actor_mark) about [Acme](amolino://oppsituation_acme).')).toEqual({
      parts: [
        { kind: TextKind.Plain, text: 'Ask ' },
        { kind: TextKind.Person, text: 'Mark' },
        { kind: TextKind.Plain, text: ' about ' },
        { kind: TextKind.WonDeal, text: 'Acme' },
        { kind: TextKind.Plain, text: '.' },
      ],
      personIds: ['mark'],
      wonDealIds: ['acme'],
    })
  })

  it('lists a deal that is linked twice once, and leaves plain text alone', () => {
    const link = '[Acme](amolino://oppsituation_acme)'
    expect(parseLinkedText(`${link} and ${link}`).wonDealIds).toEqual(['acme'])
    expect(parseLinkedText('No links').parts).toEqual([{ kind: TextKind.Plain, text: 'No links' }])
  })
})

describe('formatDaysAgo', () => {
  it('rounds to whole days, and is never less than one', () => {
    expect(formatDaysAgo('2026-10-19T02:20:00Z', '2026-10-21')).toBe('2 days ago')
    expect(formatDaysAgo('2026-10-20T20:00:00Z', '2026-10-21')).toBe('1 day ago')
  })
})

describe('getStrategiesView', () => {
  it('fills in past wins and leaves no unread links in the text', () => {
    const view = getStrategiesView(sample, company)
    expect(view.strategies).toHaveLength(sample.strategies.length)
    expect(view.strategies[0]!.steps[0]!.pastWins).toEqual([
      expect.objectContaining({ id: 'wattle-ridge', ownerName: 'Dan Okafor' }),
    ])
    expect(JSON.stringify(view)).not.toContain('amolino://')
  })

  it('puts every step in exactly one action', () => {
    const view = getStrategiesView(sample, company)
    const covered = view.actions.flatMap((action) => action.fromSteps.map((s) => `${s.strategyId}/${s.stepIndex}`))
    const all = view.strategies.flatMap((strategy) => strategy.steps.map((_, index) => `${strategy.id}/${index}`))
    expect([...covered].sort()).toEqual([...all].sort())
  })

  it("lists a strategy's own actions", () => {
    const view = getStrategiesView(sample, company)
    for (const strategy of view.strategies) {
      const actions = getStrategyActions(view, strategy.id)
      expect(actions.length).toBeGreaterThan(0)
      expect(actions.every((action) => action.strategyIds.includes(strategy.id))).toBe(true)
    }
  })

  it('throws when the sample refers to something that does not exist', () => {
    const withSummary = (description: string) => ({
      ...sample,
      strategies: [{ ...sample.strategies[0]!, description }, ...sample.strategies.slice(1)],
    })
    expect(() => getStrategiesView({ ...sample, opportunity_id: 'nope' }, company)).toThrow(
      /unknown opportunity "nope"/,
    )
    expect(() => getStrategiesView(withSummary('[X](amolino://actor_nope)'), company)).toThrow(/unknown stakeholder/)
    expect(() => getStrategiesView(withSummary('[X](amolino://oppsituation_nope)'), company)).toThrow(
      /unknown won deal/,
    )
  })
})

describe('parseSampleStrategies', () => {
  it('rejects strategies that are not newest first', () => {
    expect(() => parseSampleStrategies({ ...sample, strategies: [...sample.strategies].reverse() })).toThrow(
      /newest first/,
    )
  })

  it("rejects an action whose steps don't come from its strategies", () => {
    const [first, ...rest] = sample.action_plan
    const strategyIds = [...first!.strategy_ids, 'site-managers']
    const action_plan = [{ ...first, strategy_ids: strategyIds }, ...rest]
    expect(() => parseSampleStrategies({ ...sample, action_plan })).toThrow(/from_steps must come from exactly/)
  })
})

describe('getBuildProgress', () => {
  it('starts on the first stage and ends when the first strategy is ready', () => {
    expect(getBuildProgress(0)).toEqual({ isReady: false, stageIndex: 0, percent: 0, secondsLeft: BUILD_SECONDS })
    expect(getBuildProgress(BUILD_SECONDS)).toEqual({
      isReady: true,
      stageIndex: BUILD_STAGES.length - 1,
      percent: 100,
      secondsLeft: 0,
    })
    expect(getBuildProgress(BUILD_SECONDS + 1).isReady).toBe(true)
  })

  it('moves through the stages in order, and is writing strategies at the end', () => {
    const stages = Array.from({ length: BUILD_SECONDS }, (_, second) => getBuildProgress(second).stageIndex)
    expect(stages).toEqual([...stages].sort((a, b) => a - b))
    expect(BUILD_STAGES[stages.at(-1)!]).toBe(GenerationStageValue.GeneratingStrategies)
  })
})
