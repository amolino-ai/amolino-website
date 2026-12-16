import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { OpportunityPageSection, OpportunityPageView } from './opportunity-page'

const OPPORTUNITY_PAGE_COPY_FILE = 'product-widgets/opportunity-page.yaml'
const HELP_PATH_PREFIX = '/help/'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** One widget's text: its accessible name, and the line under it telling readers what they can click. */
const viewCopySchema = z.object({ label: z.string(), hint: z.string().optional() }).strict()

const opportunityPageCopySchema = z
  .object({
    opportunityId: z.string(),
    views: z
      .object({
        [OpportunityPageView.Overview]: viewCopySchema,
        [OpportunityPageView.Details]: viewCopySchema,
        [OpportunityPageView.Feed]: viewCopySchema,
        [OpportunityPageView.Playbook]: viewCopySchema,
      })
      .strict(),
    sectionLinks: z.record(
      z.nativeEnum(OpportunityPageSection),
      z.object({ href: z.string().startsWith(HELP_PATH_PREFIX), label: z.string() }).strict(),
    ),
    forecastCategory: z.string(),
    summary: z.string(),
    closingStrategies: z.array(z.string()).nonempty(),
    actionPlan: z
      .object({
        title: z.string(),
        due: z.string().regex(ISO_DATE),
        description: z.string(),
        relatedStrategy: z.string(),
      })
      .strict(),
  })
  .strict()
  .refine((copy) => copy.closingStrategies.includes(copy.actionPlan.relatedStrategy), {
    message: 'actionPlan.relatedStrategy must be one of closingStrategies',
    path: ['actionPlan', 'relatedStrategy'],
  })

export type OpportunityPageCopy = z.infer<typeof opportunityPageCopySchema>
export type SectionLink = NonNullable<OpportunityPageCopy['sectionLinks'][OpportunityPageSection]>

/** Loads the opportunity page wireframe's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getOpportunityPageCopy = cache(async (): Promise<OpportunityPageCopy> => {
  const raw = await loadYAML<unknown>(OPPORTUNITY_PAGE_COPY_FILE)
  const result = opportunityPageCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${OPPORTUNITY_PAGE_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
