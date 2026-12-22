import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { VerdictTone } from './explainer-types'

export { VerdictTone }

/**
 * Explainers: a list of examples (messages, events) and what Amolino does with each, all written in a YAML file in
 * content/product-widgets/explainers/. To add one, write its file, add its name to EXPLAINERS, and give it a widget
 * constant and an entry in InteractiveWidget's WIDGETS list.
 */
export const EXPLAINERS = ['close-date-evidence'] as const
export type ExplainerName = (typeof EXPLAINERS)[number]

const EXPLAINERS_FOLDER = 'product-widgets/explainers'

const explainerItemSchema = z
  .object({
    id: z.string(),
    /** Where the example comes from, e.g. "Email from the buyer". */
    source: z.string(),
    text: z.string(),
    verdict: z.object({ tone: z.nativeEnum(VerdictTone), label: z.string() }).strict(),
    facts: z.array(z.object({ label: z.string(), value: z.string() }).strict()),
    explanation: z.string(),
  })
  .strict()

const explainerSchema = z
  .object({
    intro: z.string(),
    listLabel: z.string(),
    emptyText: z.string(),
    closeLabel: z.string(),
    hint: z.string(),
    items: z.array(explainerItemSchema).nonempty(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const ids = new Set<string>()
    data.items.forEach((item, index) => {
      if (ids.has(item.id))
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['items', index], message: `Duplicate id "${item.id}"` })
      ids.add(item.id)
    })
  })

export type Explainer = z.infer<typeof explainerSchema>
export type ExplainerItem = Explainer['items'][number]

/** Validates an explainer's YAML. Throws with every problem found. */
export function parseExplainer(name: string, raw: unknown): Explainer {
  const result = explainerSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid explainer in content/${EXPLAINERS_FOLDER}/${name}.yaml: ${result.error.message}`)
  }
  return result.data
}

/** Loads an explainer. Throws (failing the build) if its file is invalid. Cached per render. */
export const getExplainer = cache(
  async (name: ExplainerName): Promise<Explainer> =>
    parseExplainer(name, await loadYAML<unknown>(`${EXPLAINERS_FOLDER}/${name}.yaml`)),
)
