/**
 * Data for the strategies_* widgets: one sample opportunity's strategies and action plan, and the progress the app
 * shows while it builds them. Pure and client-safe: it takes the loaded samples and returns plain data.
 */
import {
  GenerationStageValue,
  HISTORICAL_GENERATION_STAGE_SECONDS,
  type GenerationStage,
  type OpportunityActionPlanStep,
  type StrategyResponse,
} from './app-types.generated'
import { toDate } from './format'
import type { SampleCompany } from './sample-company'

/** A strategy as the sample file has it: the parts of the app's StrategyResponse that the page shows. */
export type SampleStrategy = Required<Pick<StrategyResponse, 'created_at' | 'updated_at'>> &
  Pick<StrategyResponse, 'title' | 'category' | 'description' | 'steps'> & { id: string }

/** A strategy's step, by the strategy's id and the step's number (from 1). */
export interface StepReference {
  strategy_id: string
  step: number
}

/** An action as the sample file has it. The app doesn't record which steps an action came from; the sample does. */
export type SampleAction = Required<OpportunityActionPlanStep> & { from_steps: StepReference[] }

export interface SampleWonDeal {
  id: string
  display_name: string
  value: number
  close_date: string
  owner_id: string
}

export interface SampleStrategies {
  opportunity_id: string
  won_deals: SampleWonDeal[]
  strategies: SampleStrategy[]
  action_plan: SampleAction[]
}

/** What a piece of a strategy's text is: plain words, or a link to a person or to a deal the team won. */
export enum TextKind {
  Plain = 'plain',
  Person = 'person',
  WonDeal = 'won-deal',
}

export interface TextPart {
  kind: TextKind
  text: string
}

export interface PastWin {
  id: string
  displayName: string
  value: number
  closeDate: string
  ownerName: string
}

export interface StrategyStep {
  title: string
  description: TextPart[]
  rationale: TextPart[]
  /** The won deals the rationale links to, each once. */
  pastWins: PastWin[]
}

export interface Strategy {
  id: string
  title: string
  category: string
  createdAt: string
  /** When it last changed, measured from the sample's "today", e.g. "2 days ago". */
  updatedAgo: string
  summary: TextPart[]
  steps: StrategyStep[]
}

export interface PlannedAction {
  id: string
  title: string
  due: string | null
  parts: { title: string; description: string }[]
  strategyIds: string[]
  fromSteps: { strategyId: string; stepIndex: number }[]
}

export interface StrategiesView {
  opportunityId: string
  opportunityName: string
  strategies: Strategy[]
  actions: PlannedAction[]
}

/** The app's links in strategy text: `[name](amolino://actor_id)` and `[name](amolino://oppsituation_id)`. */
const TEXT_LINK = /\[([^\]]+)\]\(amolino:\/\/(actor|oppsituation)_([^)]+)\)/g
type LinkType = 'actor' | 'oppsituation'
const LINK_KINDS: Record<LinkType, TextKind> = {
  actor: TextKind.Person,
  oppsituation: TextKind.WonDeal,
}

interface LinkedText {
  parts: TextPart[]
  personIds: string[]
  wonDealIds: string[]
}

/** Splits a strategy's text into plain words and links. */
export function parseLinkedText(markdown: string): LinkedText {
  const parts: TextPart[] = []
  const ids: Record<LinkType, string[]> = { actor: [], oppsituation: [] }
  let end = 0
  for (const match of markdown.matchAll(TEXT_LINK)) {
    const [link, name, type, id] = match as unknown as [string, string, LinkType, string]
    if (match.index > end) parts.push({ kind: TextKind.Plain, text: markdown.slice(end, match.index) })
    parts.push({ kind: LINK_KINDS[type], text: name })
    ids[type].push(id)
    end = match.index + link.length
  }
  if (end < markdown.length) parts.push({ kind: TextKind.Plain, text: markdown.slice(end) })
  return { parts, personIds: [...new Set(ids.actor)], wonDealIds: [...new Set(ids.oppsituation)] }
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** "2 days ago": the app's formatRelativeDate, for changes at least a day old. */
export function formatDaysAgo(date: string, today: string): string {
  const days = Math.max(1, Math.round((toDate(today).getTime() - toDate(date).getTime()) / MS_PER_DAY))
  return `${days} day${days === 1 ? '' : 's'} ago`
}

/** Finds an item by id, or throws naming what refers to it, so a typo in the sample fails the build. */
function findById<T>(items: readonly T[], getId: (item: T) => string | null | undefined, id: string, what: string): T {
  const item = items.find((candidate) => getId(candidate) === id)
  if (!item) throw new Error(`Sample strategies: unknown ${what} "${id}"`)
  return item
}

/** Joins the sample strategies with the sample company. Throws if anything they refer to doesn't exist. */
export function getStrategiesView(sample: SampleStrategies, company: SampleCompany): StrategiesView {
  const opportunity = findById(company.opportunities, (o) => o.id, sample.opportunity_id, 'opportunity')
  const wins = sample.won_deals.map(
    (deal): PastWin => ({
      id: deal.id,
      displayName: deal.display_name,
      value: deal.value,
      closeDate: deal.close_date,
      ownerName: findById(company.team, (member) => member.id, deal.owner_id, 'owner').name,
    }),
  )
  const readText = (markdown: string) => {
    const text = parseLinkedText(markdown)
    text.personIds.forEach((id) => findById(opportunity.stakeholders ?? [], (s) => s.actor_id, id, 'stakeholder'))
    return { parts: text.parts, pastWins: text.wonDealIds.map((id) => findById(wins, (w) => w.id, id, 'won deal')) }
  }

  const strategies = sample.strategies.map(
    (strategy): Strategy => ({
      id: strategy.id,
      title: strategy.title,
      category: strategy.category,
      createdAt: strategy.created_at,
      updatedAgo: formatDaysAgo(strategy.updated_at, company.as_of),
      summary: readText(strategy.description).parts,
      steps: strategy.steps.map((step) => {
        const rationale = readText(step.justification)
        return {
          title: step.title,
          description: readText(step.description).parts,
          rationale: rationale.parts,
          pastWins: rationale.pastWins,
        }
      }),
    }),
  )

  const actions = sample.action_plan.map(
    (action, index): PlannedAction => ({
      id: `action-${index + 1}`,
      title: action.title,
      due: action.due,
      parts: action.parts,
      strategyIds: action.strategy_ids.map((id) => findById(strategies, (s) => s.id, id, 'strategy').id),
      fromSteps: action.from_steps.map(({ strategy_id, step }) => {
        const strategy = findById(strategies, (s) => s.id, strategy_id, 'strategy')
        if (!strategy.steps[step - 1]) throw new Error(`Sample strategies: "${strategy_id}" has no step ${step}`)
        return { strategyId: strategy.id, stepIndex: step - 1 }
      }),
    }),
  )

  return { opportunityId: opportunity.id, opportunityName: opportunity.display_name, strategies, actions }
}

/** The actions that go with a strategy. The app lists all of them under every one of its steps. */
export function getStrategyActions(view: StrategiesView, strategyId: string): PlannedAction[] {
  return view.actions.filter((action) => action.strategyIds.includes(strategyId))
}

/**
 * The stages the app goes through until the first strategy is ready. The rest of the strategies and the action plan
 * are made after that, without a progress bar (generate_opportunity_strategies.py).
 */
export const BUILD_STAGES: readonly GenerationStage[] = [
  GenerationStageValue.Queued,
  GenerationStageValue.Initializing,
  GenerationStageValue.LoadingContext,
  GenerationStageValue.LoadingDocuments,
  GenerationStageValue.DetectingSituations,
  GenerationStageValue.PersistingSituations,
  GenerationStageValue.RankingSituations,
  GenerationStageValue.GeneratingStrategies,
]

const sumStageSeconds = (stages: readonly GenerationStage[]) =>
  stages.reduce((total, stage) => total + HISTORICAL_GENERATION_STAGE_SECONDS[stage], 0)

/** How long the first strategy usually takes, from the app's own estimates. */
export const BUILD_SECONDS = sumStageSeconds(BUILD_STAGES)

export interface BuildProgress {
  isReady: boolean
  /** Index in BUILD_STAGES of the stage running now. */
  stageIndex: number
  percent: number
  secondsLeft: number
}

/** Where a build is after this many of the app's seconds. */
export function getBuildProgress(elapsedSeconds: number): BuildProgress {
  const elapsed = Math.min(Math.max(elapsedSeconds, 0), BUILD_SECONDS)
  const isReady = elapsed === BUILD_SECONDS
  const running = BUILD_STAGES.findIndex((_, index) => elapsed < sumStageSeconds(BUILD_STAGES.slice(0, index + 1)))
  return {
    isReady,
    stageIndex: isReady ? BUILD_STAGES.length - 1 : running,
    percent: Math.floor((elapsed / BUILD_SECONDS) * 100),
    secondsLeft: Math.ceil(BUILD_SECONDS - elapsed),
  }
}
