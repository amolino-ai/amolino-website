import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'

const PIPELINE_PATTERNS_COPY_FILE = 'product-widgets/pipeline-patterns.yaml'

const HELP_PATH_PREFIX = '/help/'

/** A zod object with one required key per pattern, each checked with the given schema. */
function everyPattern<T extends z.ZodTypeAny>(schema: T) {
  return z
    .object({
      stalled: schema,
      slipping: schema,
      zombie: schema,
      gone_silent: schema,
      pushed_in: schema,
      past_close_date: schema,
      missing_close_amount: schema,
      hollow_qualification: schema,
      next_step_missing: schema,
      thin_stakeholder_engagement: schema,
    })
    .strict()
}

const limitSchema = z.object({ title: z.string(), text: z.string() }).strict()

const pipelinePatternsCopySchema = z
  .object({
    switcherLabel: z.string(),
    pageHint: z.string(),
    cardHint: z.string(),
    emptyDetails: z.string(),
    closeDetails: z.string(),
    noDeals: z.string(),
    closeDate: z.string(),
    noAmount: z.string(),
    chartTableGroup: z.string(),
    chartTableValue: z.string(),
    chartTablePushes: z.string(),
    reasons: everyPattern(z.string()),
    salesCycle: z
      .object({
        hint: z.string(),
        sliderLabel: z.string(),
        days: z.string(),
        limits: z.object({ recentActivity: limitSchema, zombie: limitSchema, nextStep: limitSchema }).strict(),
      })
      .strict(),
    wireframe: z
      .object({
        label: z.string(),
        hint: z.string(),
        headerName: z.string(),
        headerDescription: z.string(),
        linkLabel: z.string(),
        helpPages: everyPattern(z.string().startsWith(HELP_PATH_PREFIX)),
      })
      .strict(),
  })
  .strict()

export type PipelinePatternsCopy = z.infer<typeof pipelinePatternsCopySchema>

/** Loads the pipeline widgets' text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getPipelinePatternsCopy = cache(async (): Promise<PipelinePatternsCopy> => {
  const result = pipelinePatternsCopySchema.safeParse(await loadYAML<unknown>(PIPELINE_PATTERNS_COPY_FILE))
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${PIPELINE_PATTERNS_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
