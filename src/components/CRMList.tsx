import { loadYAML } from '@/lib/content/loaders'
import { z } from 'zod'

const CRMS_FILE = 'global/crms.yaml'
const crmsSchema = z.object({ crms: z.array(z.string().min(1)).nonempty() }).strict()

/** Joins names the way a sentence does: "A or B", or "A, B, or C". */
const orList = new Intl.ListFormat('en-US', { type: 'disjunction' })

/**
 * The CRMs Amolino works with, as plain text inside a sentence. Add or change one in content/global/crms.yaml and
 * every page that uses this is updated.
 *
 *   Opportunities in your <CRMList /> that have missing information.
 */
export async function CRMList() {
  const { crms } = crmsSchema.parse(await loadYAML<unknown>(CRMS_FILE))
  return <>{orList.format(crms)}</>
}
