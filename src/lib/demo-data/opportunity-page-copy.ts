import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { OpportunityPagePiece } from './opportunity-page'

const OPPORTUNITY_PAGE_COPY_FILE = 'product-widgets/opportunity-page.yaml'
const HELP_PATH_PREFIX = '/help/'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** Where a piece's name goes in pieceLabel. */
export const PIECE_NAME_PLACEHOLDER = '{piece}'

/** A zod object with one required key per piece, each checked with the given schema. */
function everyPiece<T extends z.ZodTypeAny>(schema: T) {
  const shape = Object.fromEntries(Object.values(OpportunityPagePiece).map((piece) => [piece, schema]))
  return z.object(shape as Record<OpportunityPagePiece, T>).strict()
}

const opportunityPageCopySchema = z
  .object({
    opportunityId: z.string(),
    label: z.string(),
    hint: z.string(),
    pieceLabel: z.string().includes(PIECE_NAME_PLACEHOLDER),
    pieceNames: everyPiece(z.string()),
    pieceLinks: z.record(
      z.nativeEnum(OpportunityPagePiece),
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
export type PieceLink = NonNullable<OpportunityPageCopy['pieceLinks'][OpportunityPagePiece]>

/** Loads the opportunity page wireframe's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getOpportunityPageCopy = cache(async (): Promise<OpportunityPageCopy> => {
  const raw = await loadYAML<unknown>(OPPORTUNITY_PAGE_COPY_FILE)
  const result = opportunityPageCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${OPPORTUNITY_PAGE_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
