import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from './loaders'

const DEV_MODE_COPY_FILE = 'global/dev-mode.yaml'

/** Placeholders in the banner text, filled in by the banner. */
export const DEV_MODE_PLACEHOLDERS = {
  date: '{date}',
  name: '{name}',
  error: '{error}',
  count: '{count}',
  section: '{section}',
} as const

const devModeCopySchema = z
  .object({
    label: z.string(),
    reviewed: z.string().includes(DEV_MODE_PLACEHOLDERS.date).includes(DEV_MODE_PLACEHOLDERS.name),
    notReviewed: z.string(),
    invalid: z.string().includes(DEV_MODE_PLACEHOLDERS.error),
    builtInCode: z.string(),
    turnOff: z.string(),
    reviewedMenu: z.string().includes(DEV_MODE_PLACEHOLDERS.count),
    notReviewedMenu: z.string().includes(DEV_MODE_PLACEHOLDERS.count),
    invalidTag: z.string(),
    groups: z
      .object({
        website: z.string(),
        helpSection: z.string().includes(DEV_MODE_PLACEHOLDERS.section),
        blog: z.string(),
        glossary: z.string(),
      })
      .strict(),
  })
  .strict()

export type DevModeCopy = z.infer<typeof devModeCopySchema>

/** Loads the dev-mode banner's text. Throws if the file is invalid. Cached per render. */
export const getDevModeCopy = cache(async (): Promise<DevModeCopy> => {
  const raw = await loadYAML<unknown>(DEV_MODE_COPY_FILE)
  const result = devModeCopySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid dev-mode text in content/${DEV_MODE_COPY_FILE}: ${result.error.message}`)
  }
  return result.data
})
