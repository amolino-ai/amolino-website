import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import { fillTemplate } from './fill-template'

/** Loads and checks content/demo-data/sample-situations.yaml, all the text in strategies_situations_wireframe. */

export const SAMPLE_SITUATIONS_FILE = 'demo-data/sample-situations.yaml'
/** The wireframe has one column per situation. It's also the most one run in the app writes strategies for. */
const SITUATION_COUNT = 3
/** The wireframe draws one lesson's line on the left of the column and the other's on the right. */
const LESSONS_PER_SITUATION = 2

const headingSchema = z.object({ title: z.string(), description: z.string() }).strict()

const pastDealSchema = z
  .object({ id: z.string(), name: z.string(), details: z.array(z.string()), explanation: z.string() })
  .strict()

const situationSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    effect: z.string(),
    explanation: z.string(),
    now: z.string(),
    strategy: z.string(),
    strategyExplanation: z.string(),
    lessons: z
      .array(z.object({ id: z.string(), from: z.string(), whatWorked: z.string(), step: z.string() }).strict())
      .length(LESSONS_PER_SITUATION),
  })
  .strict()

const sampleSituationsSchema = z
  .object({
    label: z.string(),
    hint: z.string(),
    past: headingSchema,
    openDeal: headingSchema,
    legend: z
      .object({
        label: z.string(),
        pastSituation: z.string(),
        currentSituation: z.string(),
        strategyStep: z.string(),
        actionStep: z.string(),
      })
      .strict(),
    labels: z
      .object({
        situation: z.string(),
        situationAgain: z.string().includes('{situation}'),
        strategy: z.string(),
        stepSource: z.string().includes('{deal}'),
        actionPlan: z.string(),
        actionPlanDescription: z.string(),
      })
      .strict(),
    pastDeals: z.array(pastDealSchema).nonempty(),
    situations: z.array(situationSchema).length(SITUATION_COUNT),
    actionPlan: z
      .object({
        explanation: z.string(),
        actions: z.array(z.object({ title: z.string(), lessons: z.array(z.string()).nonempty() }).strict()).nonempty(),
      })
      .strict(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })

    const dealIds = new Set(data.pastDeals.map(({ id }) => id))
    const lessons = data.situations.flatMap((situation) => situation.lessons)
    const lessonIds = new Set(lessons.map(({ id }) => id))
    const plannedIds = data.actionPlan.actions.flatMap((action) => action.lessons)

    if (lessonIds.size !== lessons.length) fail('situations', 'every lesson needs its own id')
    for (const { id, from } of lessons) {
      if (!dealIds.has(from)) fail('situations', `lesson "${id}" is from "${from}", which isn't one of the pastDeals`)
      const timesPlanned = plannedIds.filter((plannedId) => plannedId === id).length
      if (timesPlanned !== 1) fail('actionPlan', `lesson "${id}" must be in exactly one action, not ${timesPlanned}`)
    }
    for (const id of plannedIds) {
      if (!lessonIds.has(id)) fail('actionPlan', `"${id}" isn't a lesson of any situation`)
    }
  })

type SampleSituations = z.infer<typeof sampleSituationsSchema>

/** What the team did in a past deal, and the step it became for the open deal. */
export interface Lesson {
  id: string
  dealName: string
  whatWorked: string
  step: string
  /** Names the past deal, under the step. */
  stepSource: string
}

export interface Situation {
  id: string
  name: string
  effect: string
  explanation: string
  /** The situation's name, as it shows up again in the open deal. */
  nameAgain: string
  now: string
  strategy: string
  strategyExplanation: string
  lessons: Lesson[]
}

/** A past deal that taught Amolino something about a situation, as an arrow from one to the other. */
export interface SituationArrow {
  dealIndex: number
  situationIndex: number
  /** What it taught. */
  lessonIds: string[]
}

/** Everything the wireframe draws, with the names filled in. */
export interface SituationsView extends Pick<
  SampleSituations,
  'label' | 'hint' | 'past' | 'openDeal' | 'legend' | 'labels'
> {
  pastDeals: { id: string; name: string; details: string[]; explanation: string; lessonIds: string[] }[]
  situations: Situation[]
  arrows: SituationArrow[]
  /** Each action names the situations it helps with. */
  actionPlan: { explanation: string; actions: { title: string; situations: string[]; lessonIds: string[] }[] }
}

function buildView({ label, hint, past, openDeal, legend, labels, ...data }: SampleSituations): SituationsView {
  const dealNames = new Map(data.pastDeals.map(({ id, name }) => [id, name]))
  const getDealName = (id: string) => {
    const name = dealNames.get(id)
    if (name === undefined) throw new Error(`Unknown past deal "${id}"`)
    return name
  }

  const arrows = data.situations.flatMap(({ lessons }, situationIndex) =>
    data.pastDeals.flatMap((deal, dealIndex) => {
      const lessonIds = lessons.filter(({ from }) => from === deal.id).map(({ id }) => id)
      return lessonIds.length > 0 ? [{ dealIndex, situationIndex, lessonIds }] : []
    }),
  )

  return {
    label,
    hint,
    past,
    openDeal,
    legend,
    labels,
    pastDeals: data.pastDeals.map((deal, index) => ({
      ...deal,
      lessonIds: arrows.filter(({ dealIndex }) => dealIndex === index).flatMap(({ lessonIds }) => lessonIds),
    })),
    situations: data.situations.map((situation) => ({
      ...situation,
      nameAgain: fillTemplate(labels.situationAgain, { situation: situation.name }),
      lessons: situation.lessons.map(({ id, from, whatWorked, step }) => ({
        id,
        dealName: getDealName(from),
        whatWorked,
        step,
        stepSource: fillTemplate(labels.stepSource, { deal: getDealName(from) }),
      })),
    })),
    arrows,
    actionPlan: {
      explanation: data.actionPlan.explanation,
      actions: data.actionPlan.actions.map(({ title, lessons }) => ({
        title,
        situations: data.situations
          .filter((situation) => situation.lessons.some(({ id }) => lessons.includes(id)))
          .map(({ name }) => name),
        lessonIds: lessons,
      })),
    },
  }
}

/** Checks the sample file and fills in its names. Throws with every problem found. */
export function parseSampleSituations(raw: unknown): SituationsView {
  const result = sampleSituationsSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid sample data in content/${SAMPLE_SITUATIONS_FILE}: ${result.error.message}`)
  }
  return buildView(result.data)
}

/** Loads the wireframe's text. Throws (failing the build) if the file is invalid. Cached per render. */
export const getSampleSituations = cache(
  async (): Promise<SituationsView> => parseSampleSituations(await loadYAML<unknown>(SAMPLE_SITUATIONS_FILE)),
)
