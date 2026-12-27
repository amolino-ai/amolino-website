import { beforeAll, describe, expect, it } from 'vitest'
import { loadYAML } from '../content/loaders'
import { parseSampleSituations, SAMPLE_SITUATIONS_FILE } from './sample-situations'

let text: string

beforeAll(async () => {
  text = JSON.stringify(await loadYAML<unknown>(SAMPLE_SITUATIONS_FILE))
})

const parse = () => parseSampleSituations(JSON.parse(text))
/** The real sample with one piece of text replaced. */
const parseWith = (from: string, to: string) => {
  expect(text).toContain(from)
  return parseSampleSituations(JSON.parse(text.replace(from, to)))
}

describe('parseSampleSituations', () => {
  it('names the past deal beside what worked there, and under the step it became', () => {
    const view = parse()
    expect(view.situations[0]!.nameAgain).toBe('Pricing pressure again')
    for (const lesson of view.situations.flatMap((situation) => situation.lessons)) {
      expect(view.pastDeals.map((deal) => deal.name)).toContain(lesson.dealName)
      expect(lesson.stepSource).toBe(`From ${lesson.dealName}`)
    }
  })

  it('draws an arrow for each deal a lesson comes from, and marks deals with nothing to learn', () => {
    const view = parse()
    const arrows = view.arrows.map((arrow) => [
      view.pastDeals[arrow.dealIndex]!.id,
      view.situations[arrow.situationIndex]!.id,
    ])
    expect(arrows).toEqual([
      ['northfield', 'pricing-pressure'],
      ['acme', 'pricing-pressure'],
      ['acme', 'security-review'],
      ['larkspur', 'security-review'],
      ['larkspur', 'champion-goes-silent'],
      ['tessera', 'champion-goes-silent'],
    ])
    expect(view.pastDeals.filter((deal) => deal.lessonIds.length === 0).map((deal) => deal.id)).toEqual([
      'quillon',
      'pinecrest',
    ])
  })

  it('knows which lessons each past deal, arrow and action is connected to', () => {
    const view = parse()
    const lessons = view.situations.flatMap((situation) => situation.lessons)
    for (const deal of view.pastDeals) {
      const learned = lessons.filter((lesson) => lesson.dealName === deal.name).map(({ id }) => id)
      expect([...deal.lessonIds].sort()).toEqual(learned.sort())
    }
    const everyLesson = lessons.map(({ id }) => id).sort()
    expect(view.arrows.flatMap(({ lessonIds }) => lessonIds).sort()).toEqual(everyLesson)
    expect(view.actionPlan.actions.flatMap(({ lessonIds }) => lessonIds).sort()).toEqual(everyLesson)
  })

  it('names every situation an action helps with', () => {
    expect(parse().actionPlan.actions[0]!.situations).toEqual(['Pricing pressure', 'Champion goes silent'])
  })

  it('rejects a lesson from an unknown deal, and one that is missing from the plan or in it twice', () => {
    expect(() => parseWith('"from":"tessera"', '"from":"nope"')).toThrow(/isn't one of the pastDeals/)
    expect(() => parseWith('["call-it"]', '["nope"]')).toThrow(/must be in exactly one action, not 0/)
    expect(() => parseWith('["call-it"]', '["call-it","call-the-vp"]')).toThrow(/not 2/)
  })
})
