import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { ActionPlanPiece, StrategiesPiece } from './strategies-pieces'

const STRATEGIES_COPY_FILE = 'product-widgets/strategies.yaml'
const SECTION_LINK_PREFIX = '#'

/** A zod object with one required key per value of an enum, each checked with the given schema. */
function everyValue<K extends string, T extends z.ZodTypeAny>(values: Record<string, K>, schema: T) {
  const shape = Object.fromEntries(Object.values(values).map((value) => [value, schema]))
  return z.object(shape as Record<K, T>).strict()
}

const strategiesCopySchema = z
  .object({
    explore: z
      .object({
        switcherLabel: z.string(),
        strategyDetailsHint: z.string(),
        actionPlanHint: z.string(),
        emptyStrategy: z.string(),
        emptyAction: z.string(),
        closeStrategy: z.string(),
        closeAction: z.string(),
        strategyBreadcrumb: z.string().includes('{number}'),
      })
      .strict(),
    build: z
      .object({
        hint: z.string(),
        progressLabel: z.string(),
        readyTitle: z.string(),
        readyDescription: z.string(),
        restart: z.string(),
      })
      .strict(),
    stepsToActions: z
      .object({
        intro: z.string(),
        hint: z.string(),
        stepsLabel: z.string(),
      })
      .strict(),
    guide: z
      .object({
        label: z.string(),
        hint: z.string(),
        pinLabel: z.string().includes('{name}'),
        parts: everyValue(
          StrategiesPiece,
          z.object({ name: z.string(), link: z.string().startsWith(SECTION_LINK_PREFIX) }).strict(),
        ),
      })
      .strict(),
    actionPlanWireframe: z
      .object({
        label: z.string(),
        hint: z.string(),
        pieces: everyValue(ActionPlanPiece, z.object({ name: z.string(), description: z.string() }).strict()),
      })
      .strict(),
  })
  .strict()

export type StrategiesCopy = z.infer<typeof strategiesCopySchema>

/** Loads the strategies widgets' text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getStrategiesCopy = cache(async (): Promise<StrategiesCopy> => {
  const result = strategiesCopySchema.safeParse(await loadYAML<unknown>(STRATEGIES_COPY_FILE))
  if (!result.success) {
    throw new Error(`Invalid widget text in content/${STRATEGIES_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
