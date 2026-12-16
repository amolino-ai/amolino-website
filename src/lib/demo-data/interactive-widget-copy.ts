import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'

const INTERACTIVE_WIDGET_COPY_FILE = 'product-widgets/interactive-widget.yaml'

const interactiveWidgetCopySchema = z
  .object({
    sampleDataLabel: z.string(),
  })
  .strict()

export type InteractiveWidgetCopy = z.infer<typeof interactiveWidgetCopySchema>

/** Loads the text of the frame around every widget. Throws (failing the build) if the file is invalid. Cached per render. */
export const getInteractiveWidgetCopy = cache(async (): Promise<InteractiveWidgetCopy> => {
  const raw = await loadYAML<unknown>(INTERACTIVE_WIDGET_COPY_FILE)
  const result = interactiveWidgetCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${INTERACTIVE_WIDGET_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
