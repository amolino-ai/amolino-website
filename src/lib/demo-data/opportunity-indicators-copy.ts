import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { INDICATOR_PARTS, type IndicatorPart } from './opportunity-indicators'

const OPPORTUNITY_INDICATORS_COPY_FILE = 'product-widgets/opportunity-indicators.yaml'

/** An optional hint under each part shown on its own. */
const partHintsSchema = z
  .object(
    Object.fromEntries(INDICATOR_PARTS.map((part) => [part, z.string().optional()])) as Record<
      IndicatorPart,
      z.ZodOptional<z.ZodString>
    >,
  )
  .strict()

const opportunityIndicatorsCopySchema = z
  .object({
    switcherLabel: z.string(),
    opportunities: z.array(z.object({ id: z.string(), label: z.string() }).strict()).nonempty(),
    hint: z.string(),
    emptyPanel: z.string(),
    closePanel: z.string(),
    documentPreviewUnavailable: z.string(),
    activityBarsLabel: z.string(),
    copySummary: z.string(),
    copiedSummary: z.string(),
    historyChartLabel: z.string(),
    historyTableDate: z.string(),
    historyTableHealth: z.string(),
    historyTableChange: z.string(),
    historyTableDescription: z.string(),
    changeUp: z.string(),
    changeDown: z.string(),
    changeNone: z.string(),
    noBlockers: z.string(),
    noCompetitors: z.string(),
    noSuggestedActions: z.string(),
    partHints: partHintsSchema,
  })
  .strict()

export type OpportunityIndicatorsCopy = z.infer<typeof opportunityIndicatorsCopySchema>

/** Loads the Indicators widget's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getOpportunityIndicatorsCopy = cache(async (): Promise<OpportunityIndicatorsCopy> => {
  const raw = await loadYAML<unknown>(OPPORTUNITY_INDICATORS_COPY_FILE)
  const result = opportunityIndicatorsCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${OPPORTUNITY_INDICATORS_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
