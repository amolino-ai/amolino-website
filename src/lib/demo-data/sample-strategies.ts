import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { getSampleCompany } from './sample-company'
import { getStrategiesView, type SampleStrategies, type StrategiesView } from './strategies'

/** Loads and checks content/demo-data/sample-strategies.yaml, the strategies behind the strategies_* widgets. */

export const SAMPLE_STRATEGIES_FILE = 'demo-data/sample-strategies.yaml'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** generate_opportunity_strategies.py: the most strategies in one run, so also the most an action plan can cover. */
const MAX_STRATEGIES_PER_RUN = 3
/** generate_strategy.py's prompt: "Generate at most 5 steps." */
const MAX_STEPS_PER_STRATEGY = 5

const isoDate = z.string().regex(ISO_DATE, 'Use YYYY-MM-DD')
const isoDateTime = z.string().datetime()

const wonDealSchema = z
  .object({
    id: z.string(),
    display_name: z.string(),
    value: z.number().positive(),
    close_date: isoDate,
    owner_id: z.string(),
  })
  .strict()

const strategySchema = z
  .object({
    id: z.string(),
    title: z.string(),
    category: z.string(),
    created_at: isoDateTime,
    updated_at: isoDateTime,
    description: z.string(),
    steps: z
      .array(z.object({ title: z.string(), description: z.string(), justification: z.string() }).strict())
      .nonempty()
      .max(MAX_STEPS_PER_STRATEGY),
  })
  .strict()

const actionSchema = z
  .object({
    title: z.string(),
    due: isoDate.nullable(),
    strategy_ids: z.array(z.string()).nonempty(),
    from_steps: z.array(z.object({ strategy_id: z.string(), step: z.number().int().positive() }).strict()).nonempty(),
    parts: z.array(z.object({ title: z.string(), description: z.string() }).strict()).nonempty(),
  })
  .strict()

const sampleStrategiesSchema: z.ZodType<SampleStrategies> = z
  .object({
    opportunity_id: z.string(),
    won_deals: z.array(wonDealSchema).nonempty(),
    strategies: z.array(strategySchema).nonempty().max(MAX_STRATEGIES_PER_RUN),
    action_plan: z.array(actionSchema).nonempty(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const fail = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message })

    data.strategies.forEach((strategy, index) => {
      const previous = data.strategies[index - 1]
      if (previous && strategy.created_at > previous.created_at)
        fail(['strategies', index], `${strategy.id}: strategies must be listed newest first, as in the app`)
    })
    data.action_plan.forEach((action, index) => {
      const fromStrategies = new Set(action.from_steps.map((step) => step.strategy_id))
      const isSame =
        fromStrategies.size === action.strategy_ids.length && action.strategy_ids.every((id) => fromStrategies.has(id))
      if (!isSame) fail(['action_plan', index], 'from_steps must come from exactly the strategies in strategy_ids')
    })
  })

/** Validates the sample strategies. Throws with every problem found. */
export function parseSampleStrategies(raw: unknown): SampleStrategies {
  const result = sampleStrategiesSchema.safeParse(raw)
  if (!result.success) throw new Error(`Invalid content/${SAMPLE_STRATEGIES_FILE}: ${result.error.message}`)
  return result.data
}

/** Loads the sample strategies. Throws (failing the build) if the file is invalid. Cached per render. */
export const getSampleStrategies = cache(async (): Promise<StrategiesView> => {
  const [raw, company] = await Promise.all([loadYAML<unknown>(SAMPLE_STRATEGIES_FILE), getSampleCompany()])
  return getStrategiesView(parseSampleStrategies(raw), company)
})
