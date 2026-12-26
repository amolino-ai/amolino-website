import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { OpportunityPagePiece } from './opportunity-page'

const OPPORTUNITY_PAGE_COPY_FILE = 'product-widgets/opportunity-page.yaml'
const HELP_PATH_PREFIX = '/help/'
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
    pieceDescriptions: everyPiece(z.string()),
    pieceLinks: everyPiece(z.object({ href: z.string().startsWith(HELP_PATH_PREFIX), label: z.string() }).strict()),
    summary: z.string(),
  })
  .strict()

export type OpportunityPageCopy = z.infer<typeof opportunityPageCopySchema>

/** Loads the opportunity page wireframe's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getOpportunityPageCopy = cache(async (): Promise<OpportunityPageCopy> => {
  const raw = await loadYAML<unknown>(OPPORTUNITY_PAGE_COPY_FILE)
  const result = opportunityPageCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${OPPORTUNITY_PAGE_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
