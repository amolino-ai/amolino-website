import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'

const CORE_PROPERTIES_COPY_FILE = 'product-widgets/core-properties.yaml'

const corePropertiesCopySchema = z
  .object({
    switcherLabel: z.string(),
    opportunities: z.array(z.object({ id: z.string(), label: z.string() }).strict()).nonempty(),
    hint: z.string(),
    emptyPanel: z.string(),
    closePanel: z.string(),
    chartLabel: z.string(),
    tableUpdated: z.string(),
    tableCloseDate: z.string(),
    tableChange: z.string(),
  })
  .strict()

export type CorePropertiesCopy = z.infer<typeof corePropertiesCopySchema>

/** Loads the Core properties widget's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getCorePropertiesCopy = cache(async (): Promise<CorePropertiesCopy> => {
  const raw = await loadYAML<unknown>(CORE_PROPERTIES_COPY_FILE)
  const result = corePropertiesCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${CORE_PROPERTIES_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
