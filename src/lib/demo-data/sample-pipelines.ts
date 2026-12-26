import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { PipelinePatternCardKey } from './app-types.generated'
import {
  daysBetween,
  getSalesCycleWindows,
  MEDDPICC_FIELDS,
  type PipelineOpportunity,
  type PipelineQuarter,
  type SamplePipeline,
} from './pipeline-patterns'

/** Loads and checks content/demo-data/sample-pipelines.yaml, the deals behind the pipeline_* widgets. */

export const SAMPLE_PIPELINES_FILE = 'demo-data/sample-pipelines.yaml'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const isoDate = z.string().regex(ISO_DATE, 'Use YYYY-MM-DD')
const ratio = z.number().min(0).max(1)
const count = z.number().int().nonnegative()

const lastWeekSchema = z.record(z.nativeEnum(PipelinePatternCardKey), z.number())

const pipelineSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    average_sales_cycle_days: z.number().int().positive(),
    won_deal_stakeholders: z.number().int().positive(),
    last_week: lastWeekSchema,
  })
  .strict()

const opportunitySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    pipeline_id: z.string(),
    value: z.number().positive().nullable(),
    close_date: isoDate,
    previous_close_dates: z.array(isoDate),
    created_date: isoDate,
    health_score: ratio,
    earlier_health_score: ratio,
    pushed_out: count,
    last_outreach: isoDate,
    recent_outreach_count: count,
    last_reply: isoDate,
    has_next_step: z.boolean(),
    stakeholder_count: count,
    assessed_meddpicc: z.array(z.enum(MEDDPICC_FIELDS)),
  })
  .strict()

const samplePipelinesSchema = z
  .object({
    as_of: isoDate,
    quarter: z.object({ label: z.string(), start: isoDate, end: isoDate, previous_start: isoDate }).strict(),
    pipelines: z.array(pipelineSchema).nonempty(),
    opportunities: z.array(opportunitySchema).nonempty(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const pipelines = new Map(data.pipelines.map((pipeline) => [pipeline.id, pipeline]))
    const ids = new Set<string>()
    data.opportunities.forEach((deal, index) => {
      const fail = (message: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['opportunities', index], message: `${deal.id}: ${message}` })
      if (ids.has(deal.id)) fail('duplicate id')
      ids.add(deal.id)
      if (deal.close_date < data.quarter.start || deal.close_date > data.quarter.end)
        fail(`close_date must be in ${data.quarter.label}, the quarter the widgets show`)
      for (const date of [deal.created_date, deal.last_outreach, deal.last_reply])
        if (date > data.as_of) fail(`${date} is after as_of`)

      const pipeline = pipelines.get(deal.pipeline_id)
      if (!pipeline) return fail(`unknown pipeline "${deal.pipeline_id}"`)
      const { recentActivityDays } = getSalesCycleWindows(pipeline.average_sales_cycle_days)
      const isRecent = daysBetween(deal.last_outreach, data.as_of) <= recentActivityDays
      if (isRecent !== deal.recent_outreach_count > 0)
        fail(`recent_outreach_count must be above 0 exactly when last_outreach is within ${recentActivityDays} days`)
    })
  })

export interface SamplePipelines {
  as_of: string
  quarter: PipelineQuarter
  pipelines: SamplePipeline[]
  opportunities: PipelineOpportunity[]
}

/** Loads the sample pipelines. Throws (failing the build) if the file is invalid. Cached per render. */
export const getSamplePipelines = cache(async (): Promise<SamplePipelines> => {
  const result = samplePipelinesSchema.safeParse(await loadYAML<unknown>(SAMPLE_PIPELINES_FILE))
  if (!result.success) throw new Error(`Invalid content/${SAMPLE_PIPELINES_FILE}: ${result.error.message}`)
  return result.data
})
