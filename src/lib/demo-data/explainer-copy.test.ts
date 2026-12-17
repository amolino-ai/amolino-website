/** Checks that every explainer's YAML file loads, and that validation catches an editor's likely mistakes. */
import { describe, expect, it } from 'vitest'
import { loadYAML } from '../content/loaders'
import { EXPLAINERS, getExplainer, parseExplainer, VerdictTone } from './explainer-copy'

describe('explainers', () => {
  it.each(EXPLAINERS)('loads %s', async (name) => {
    const explainer = await getExplainer(name)
    expect(explainer.items.length).toBeGreaterThan(0)
  })

  it('shows both kinds of verdict in the close date evidence explainer', async () => {
    const tones = new Set((await getExplainer('close-date-evidence')).items.map((item) => item.verdict.tone))
    expect(tones).toEqual(new Set([VerdictTone.Used, VerdictTone.Ignored]))
  })

  it('rejects duplicate ids and unknown verdicts', async () => {
    const raw = (await loadYAML<unknown>('product-widgets/explainers/close-date-evidence.yaml')) as {
      items: { id: string; verdict: { tone: string } }[]
    }
    const duplicated = structuredClone(raw)
    duplicated.items[1]!.id = duplicated.items[0]!.id
    expect(() => parseExplainer('test', duplicated)).toThrow(/Duplicate id/)

    const unknownTone = structuredClone(raw)
    unknownTone.items[0]!.verdict.tone = 'maybe'
    expect(() => parseExplainer('test', unknownTone)).toThrow(/Invalid explainer/)
  })
})
