import { cache } from 'react'
import { z } from 'zod'
import { loadYAML } from '../content/loaders'
import {
  FORECAST_STATES,
  type AffiliationStatus,
  type APITimelineItem,
  type BlockerItem,
  type CompetitorsInfo,
  type DetailedBANTAnalysis,
  type ForecastTransitionSnapshot,
  type MEDDPICCAnalysis,
  type MEDDPICCFieldKey,
  type MEDDPICCFullState,
  type NeutralIdentifiedConfirmState,
  type NeutralIdentifiedNegativeState,
  type NeutralIdentifiedState,
  type NextStepCommitmentStatus,
  type NextStepsInfo,
  type OpportunityHighlights,
  type OpportunityPattern,
  type ProjectActorDetails,
  type SalesOpportunityHealth,
  type SalesOpportunityHealthScore,
} from './app-types.generated'
import { findHistoryMismatch } from './forecast-derive'
import { PAST_ACTIVITY_DAYS } from './opportunity-indicators'

/**
 * Loads and validates content/demo-data/sample-company.yaml, the fictional company behind every product widget.
 * Nested sections are typed against the app's API types (synced by scripts/sync-app-types.ts),
 * so an app change that breaks the sample data fails the build here.
 */

export const SAMPLE_COMPANY_FILE = 'demo-data/sample-company.yaml'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** Length of YYYY-MM-DD, the date part of an ISO date-time. */
const ISO_DATE_LENGTH = 10
const MIN_SENTIMENT = -100
const MAX_SENTIMENT = 100

/** z.enum that only compiles if it lists every member of the app's union type `T`. */
function appEnum<T extends string>() {
  return <const V extends readonly [T, ...T[]]>(values: V & (Exclude<T, V[number]> extends never ? unknown : never)) =>
    z.enum(values)
}

const isoDate = z.string().regex(ISO_DATE, 'Use YYYY-MM-DD')
const ratio = z.number().min(0).max(1)
const strings = z.array(z.string())
const forecastState = z.nativeEnum(FORECAST_STATES)

const meddpiccFullState = appEnum<MEDDPICCFullState>()(['negative', 'neutral', 'identified', 'confirmed'])
const neutralIdentifiedConfirm = appEnum<NeutralIdentifiedConfirmState>()(['neutral', 'identified', 'confirmed'])
const neutralIdentifiedNegative = appEnum<NeutralIdentifiedNegativeState>()(['neutral', 'identified', 'negative'])
const neutralIdentified = appEnum<NeutralIdentifiedState>()(['neutral', 'identified'])
const meddpiccFieldKey = appEnum<MEDDPICCFieldKey>()([
  'metrics',
  'economic_buyer',
  'decision_criteria',
  'decision_process',
  'paper_process',
  'identify_pain',
  'champion',
  'competition',
])
const commitmentStatus = appEnum<NextStepCommitmentStatus>()(['done', 'waiting', 'past_due'])
const opportunityPattern = appEnum<OpportunityPattern>()([
  'stalled',
  'gone_silent',
  'zombie',
  'pushed_in',
  'hollow_qualification',
  'next_step_missing',
  'slipping',
  'past_close_date',
  'missing_close_amount',
  'thin_stakeholder_engagement',
])
const affiliationStatus = appEnum<AffiliationStatus>()(['internal', 'external'])
const bantAnswer = z.enum(['yes', 'no', 'not_discussed'])

function meddpiccField<State extends z.ZodTypeAny>(state: State) {
  return z
    .object({
      state,
      details: strings.nullable().optional(),
      long_details: z.string(),
      sources: strings.optional(),
    })
    .strict()
}

const meddpiccSchema: z.ZodType<MEDDPICCAnalysis> = z
  .object({
    fields: z
      .object({
        metrics: meddpiccField(meddpiccFullState),
        economic_buyer: meddpiccField(meddpiccFullState),
        decision_criteria: meddpiccField(neutralIdentifiedNegative),
        decision_process: meddpiccField(meddpiccFullState),
        paper_process: meddpiccField(meddpiccFullState),
        identify_pain: meddpiccField(neutralIdentifiedNegative),
        champion: meddpiccField(neutralIdentifiedConfirm),
        competition: meddpiccField(neutralIdentified),
      })
      .strict(),
    memory: z
      .object({ memory: z.string(), updated_at: z.string().nullable().optional() })
      .strict()
      .nullable()
      .optional(),
    summary: z
      .array(z.object({ field: meddpiccFieldKey, text: z.string() }).strict())
      .nullable()
      .optional(),
  })
  .strict()

const bantSummary = { confidence: ratio, summary: strings.optional(), source: strings.optional() }

const bantSchema: z.ZodType<DetailedBANTAnalysis> = z
  .object({
    budget: z
      .object({ has_budget: bantAnswer, budget_amount: z.array(z.number()).nullable().optional(), ...bantSummary })
      .strict(),
    authority: z
      .object({
        has_authority: bantAnswer,
        budgetary_authority: strings.optional(),
        decision_makers: strings.optional(),
        ...bantSummary,
      })
      .strict(),
    need: z
      .object({
        has_need: bantAnswer,
        pain_points: strings.optional(),
        solution_requirements: strings.optional(),
        ...bantSummary,
      })
      .strict(),
    timeline: z.object({ has_timeline: bantAnswer, timeframe: strings.nullable().optional(), ...bantSummary }).strict(),
  })
  .strict()

const blockerSchema: z.ZodType<BlockerItem> = z
  .object({ description: z.string(), impact: z.string(), source: strings.optional(), discovered_date: isoDate })
  .strict()

const competitorsSchema: z.ZodType<CompetitorsInfo> = z
  .object({
    has_competitors: z.boolean(),
    competitors: z
      .array(
        z
          .object({
            company_name: z.string().nullable(),
            product_name: z.string().nullable().optional(),
            features: strings.optional(),
            source: strings.optional(),
            domain: z.string().nullable().optional(),
            logo_url: z.string().nullable().optional(),
          })
          .strict(),
      )
      .optional(),
    confidence: ratio,
    summary: strings.optional(),
  })
  .strict()

const commitmentSchema = z.object({ title: z.string(), text: z.string(), status: commitmentStatus }).strict()

const nextStepsSchema: z.ZodType<NextStepsInfo> = z
  .object({
    has_next_steps: z.boolean(),
    actions: z
      .array(
        z
          .object({
            action: z.string(),
            due_date: isoDate,
            seller: commitmentSchema,
            buyer: commitmentSchema,
            summary: strings.optional(),
            source: strings.optional(),
          })
          .strict(),
      )
      .optional(),
    confidence: ratio,
    summary: strings.optional(),
    source: strings.optional(),
  })
  .strict()

const highlightsSchema: z.ZodType<OpportunityHighlights> = z
  .object({
    from_date: isoDate,
    to_date: isoDate,
    highlights: z
      .array(
        z
          .object({
            type: z.enum(['positive', 'negative']),
            title: z.string(),
            detail: z.string(),
            source_doc_ids: strings.optional(),
          })
          .strict(),
      )
      .optional(),
    generated_at: z.string().optional(),
  })
  .strict()

const healthSchema: z.ZodType<SalesOpportunityHealth> = z
  .object({
    health_score: ratio,
    updated_at: isoDate.optional(),
    health_explanation: z
      .object({
        reasons: z
          .array(
            z
              .object({
                type: z.enum(['+', '-']),
                description: z.string(),
                action: z.string().nullable().optional(),
                source_abstract_document_ids: strings.optional(),
              })
              .strict(),
          )
          .optional(),
        health_reasons_summary: z.string().nullable().optional(),
      })
      .strict()
      .optional(),
    health_recommendations: strings.optional(),
  })
  .strict()

const stakeholderSchema: z.ZodType<ProjectActorDetails> = z
  .object({
    actor_id: z.string(),
    full_name: z.string(),
    email_addresses: strings.optional(),
    affiliation_status: affiliationStatus.nullable().optional(),
    role: z.string().nullable().optional(),
    sentiment: z.number().min(MIN_SENTIMENT).max(MAX_SENTIMENT).nullable().optional(),
    responsibility: z.string().nullable().optional(),
  })
  .strict()

const fromTo = <T extends z.ZodTypeAny>(value: T) =>
  z.object({ from: value.nullable().optional(), to: value.nullable().optional() }).strict()

const transitionSnapshotSchema: z.ZodType<ForecastTransitionSnapshot> = z
  .object({
    state: z.object({ from: forecastState.nullable().optional(), to: forecastState }).strict().nullable().optional(),
    value: fromTo(z.number().nonnegative()).nullable().optional(),
    expected_close_date: fromTo(isoDate).nullable().optional(),
    impact: z.number().nullable().optional(),
    health: fromTo(ratio).nullable().optional(),
  })
  .strict()

/** One point on the Health history chart. The app's history endpoint returns these (SalesOpportunityHealthScore). */
export type HealthHistoryPoint = Required<Pick<SalesOpportunityHealthScore, 'date' | 'health_score' | 'description'>>

const healthHistoryPointSchema: z.ZodType<HealthHistoryPoint> = z
  .object({ date: isoDate, health_score: ratio, description: z.string() })
  .strict()

/** One entry in the Activity timeline (the app's APITimelineItem). Dates are ISO date-times with an offset. */
const timelineItemSchema: z.ZodType<APITimelineItem> = z
  .object({
    id: z.string(),
    date: z.string().datetime({ offset: true }),
    summary: z.string().nullable(),
    document_ids: strings,
  })
  .strict()

/** The CRMs Amolino connects to (the app's primary_crm values, without the internal simulation CRM). */
export const CRM_PROVIDERS = ['hubspot', 'salesforce'] as const
export type CrmProvider = (typeof CRM_PROVIDERS)[number]

/** The deal's values in the CRM, which can differ from Amolino's (the app's sales_opportunity.crm_fields). */
const crmFieldsSchema = z
  .object({ value: z.number().nonnegative(), expected_close_date: isoDate, pipeline_stage: z.string() })
  .strict()

/** One change to Amolino's close date (the app's expected_close_date_history entries, with the reason it gives). */
const amolinoCloseDateChangeSchema = z
  .object({
    changed_at: isoDate,
    close_date: isoDate,
    reason: z.string(),
    /** True when Amolino counted this change as the deal being pushed out (a later date on new evidence). */
    pushed_out: z.boolean().optional(),
  })
  .strict()

/** One change to the CRM's close date. The CRM gives no reason. */
const crmCloseDateChangeSchema = z.object({ changed_at: isoDate, close_date: isoDate }).strict()

const closeDateHistorySchema = z
  .object({
    /** Oldest first. The last change is today's date, so it must equal expected_close_date. */
    amolino: z.array(amolinoCloseDateChangeSchema).nonempty(),
    /** Oldest first. The last change must equal crm_fields.expected_close_date. */
    crm: z.array(crmCloseDateChangeSchema).nonempty(),
  })
  .strict()

const forecastHistoryEntrySchema = z
  .object({ created_at: isoDate, transition_snapshot: transitionSnapshotSchema })
  .strict()

const opportunitySchema = z
  .object({
    id: z.string(),
    display_name: z.string(),
    company: z.object({ name: z.string(), domain: z.string(), industry: z.string() }).strict(),
    owner_id: z.string(),
    pipeline_id: z.string(),
    pipeline_stage: z.string(),
    value: z.number().nonnegative(),
    expected_close_date: isoDate,
    closed_at: isoDate.optional(),
    crm_forecast_category: z.string(),
    amolino_forecast: forecastState,
    win_probability: ratio,
    pushed_out: z.number().int().nonnegative(),
    products: strings,
    health: healthSchema,
    /** Oldest first. Each entry's `to` values must match the opportunity at that point. */
    forecast_history: z.array(forecastHistoryEntrySchema).optional(),
    meddpicc: meddpiccSchema.optional(),
    bant: bantSchema.optional(),
    blockers: z.array(blockerSchema).optional(),
    competitors: competitorsSchema.optional(),
    next_steps: nextStepsSchema.optional(),
    opportunity_highlights: highlightsSchema.optional(),
    patterns: z.array(opportunityPattern),
    stakeholders: z.array(stakeholderSchema).optional(),
    /** Oldest first. The last point is today's health, so it must equal health.health_score. */
    health_history: z.array(healthHistoryPointSchema).nonempty().optional(),
    /** Activity count per day for the last PAST_ACTIVITY_DAYS days, oldest first, ending on as_of. */
    past_activity: z.array(z.number().int().nonnegative()).length(PAST_ACTIVITY_DAYS).optional(),
    /** The Activity timeline, newest first. */
    activity: z.array(timelineItemSchema).optional(),
    /** Amolino's forecast category, named as in the CRM (Core properties, Amolino tab). */
    forecast_category: z.string().optional(),
    crm_fields: crmFieldsSchema.optional(),
    close_date_history: closeDateHistorySchema.optional(),
  })
  .strict()

const sampleCompanySchema = z
  .object({
    company: z
      .object({ name: z.string(), description: z.string(), domain: z.string(), currency: z.literal('USD') })
      .strict(),
    as_of: isoDate,
    /** The CRM the sample company has connected. */
    crm: z.enum(CRM_PROVIDERS),
    current_quarter: z.string(),
    quarters: z.array(z.object({ label: z.string(), start: isoDate, end: isoDate }).strict()).nonempty(),
    team: z
      .array(z.object({ id: z.string(), name: z.string(), role: z.string(), email: z.string().email() }).strict())
      .nonempty(),
    pipelines: z.array(z.object({ id: z.string(), name: z.string(), stages: strings.nonempty() }).strict()).nonempty(),
    forecast_targets: z
      .array(z.object({ quarter: z.string(), pipeline_id: z.string(), amount: z.number().positive() }).strict())
      .optional(),
    opportunities: z.array(opportunitySchema).nonempty(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const fail = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message })
    const quarterLabels = new Set(data.quarters.map((q) => q.label))
    const teamIds = new Set(data.team.map((member) => member.id))
    const pipelines = new Map(data.pipelines.map((pipeline) => [pipeline.id, pipeline]))
    const opportunityIds = new Set<string>()

    if (!quarterLabels.has(data.current_quarter)) fail(['current_quarter'], `Unknown quarter "${data.current_quarter}"`)
    data.forecast_targets?.forEach((target, index) => {
      if (!quarterLabels.has(target.quarter)) fail(['forecast_targets', index], `Unknown quarter "${target.quarter}"`)
      if (!pipelines.has(target.pipeline_id))
        fail(['forecast_targets', index], `Unknown pipeline "${target.pipeline_id}"`)
    })

    data.opportunities.forEach((opp, index) => {
      const path = ['opportunities', index]
      if (opportunityIds.has(opp.id)) fail(path, `Duplicate opportunity id "${opp.id}"`)
      opportunityIds.add(opp.id)
      if (!teamIds.has(opp.owner_id)) fail(path, `${opp.id}: unknown owner "${opp.owner_id}"`)
      const pipeline = pipelines.get(opp.pipeline_id)
      if (!pipeline) fail(path, `${opp.id}: unknown pipeline "${opp.pipeline_id}"`)
      else if (!pipeline.stages.includes(opp.pipeline_stage))
        fail(path, `${opp.id}: stage "${opp.pipeline_stage}" is not in pipeline "${pipeline.id}"`)

      const isClosed = opp.amolino_forecast === FORECAST_STATES.BOOKED || opp.amolino_forecast === FORECAST_STATES.LOST
      if (isClosed !== Boolean(opp.closed_at)) fail(path, `${opp.id}: closed_at must be set exactly for booked or lost`)

      const history = opp.forecast_history ?? []
      history.forEach((entry, entryIndex) => {
        if (entry.created_at > data.as_of) fail(path, `${opp.id}: history entry dated after as_of`)
        if (entryIndex > 0 && entry.created_at < history[entryIndex - 1].created_at)
          fail(path, `${opp.id}: forecast_history must be oldest first`)
      })
      const mismatch = findHistoryMismatch(opp)
      if (mismatch) fail(path, `${opp.id}: ${mismatch}`)

      if (opp.crm_fields && pipeline && !pipeline.stages.includes(opp.crm_fields.pipeline_stage))
        fail(path, `${opp.id}: CRM stage "${opp.crm_fields.pipeline_stage}" is not in pipeline "${pipeline.id}"`)

      checkHealthHistory(opp, data.as_of, (message) => fail(path, `${opp.id}: ${message}`))
      checkCloseDateHistory(opp, data.as_of, (message) => fail(path, `${opp.id}: ${message}`))
      checkActivity(opp, data.as_of, (message) => fail(path, `${opp.id}: ${message}`))
    })
  })

type RawOpportunity = z.infer<typeof opportunitySchema>

/** Health history must run oldest first up to as_of, end at today's score, and agree with forecast_history. */
function checkHealthHistory(opp: RawOpportunity, asOf: string, fail: (message: string) => void): void {
  const history = opp.health_history
  if (!history) return
  history.forEach((point, index) => {
    if (point.date > asOf) fail(`health_history point dated after as_of (${point.date})`)
    if (index > 0 && point.date <= history[index - 1].date) fail('health_history must be oldest first, one point a day')
  })
  const latest = history[history.length - 1]
  if (latest.health_score !== opp.health.health_score) {
    fail(
      `the last health_history point is ${latest.health_score}, but health.health_score is ${opp.health.health_score}`,
    )
  }
  for (const entry of opp.forecast_history ?? []) {
    const healthTo = entry.transition_snapshot.health?.to
    if (healthTo === null || healthTo === undefined) continue
    const point = history.find((p) => p.date === entry.created_at)
    if (point?.health_score !== healthTo) {
      fail(
        `forecast_history sets health to ${healthTo} on ${entry.created_at}, but health_history has no matching point`,
      )
    }
  }
}

/**
 * Close date histories must run oldest first up to as_of and end at today's dates; Amolino's must count as many
 * pushes as pushed_out, and include every close date change in forecast_history.
 */
function checkCloseDateHistory(opp: RawOpportunity, asOf: string, fail: (message: string) => void): void {
  const history = opp.close_date_history
  if (!history) return
  if (!opp.crm_fields) fail('close_date_history needs crm_fields, for the CRM history to end at')

  for (const [source, changes] of Object.entries(history)) {
    changes.forEach((change, index) => {
      if (change.changed_at > asOf) fail(`close_date_history.${source} change dated after as_of (${change.changed_at})`)
      if (index > 0 && change.changed_at <= changes[index - 1]!.changed_at)
        fail(`close_date_history.${source} must be oldest first, one change a day`)
    })
  }

  const amolino = history.amolino
  if (amolino[amolino.length - 1]!.close_date !== opp.expected_close_date)
    fail(`the last Amolino close date change must equal expected_close_date (${opp.expected_close_date})`)
  const crm = history.crm
  if (opp.crm_fields && crm[crm.length - 1]!.close_date !== opp.crm_fields.expected_close_date)
    fail(`the last CRM close date change must equal crm_fields.expected_close_date`)

  amolino.forEach((change, index) => {
    if (!change.pushed_out) return
    const previous = amolino[index - 1]
    if (!previous || change.close_date <= previous.close_date)
      fail(`close date change on ${change.changed_at} is marked pushed_out but doesn't move the date later`)
  })
  const pushes = amolino.filter((change) => change.pushed_out).length
  if (pushes !== opp.pushed_out)
    fail(`close_date_history has ${pushes} pushed-out changes, but pushed_out is ${opp.pushed_out}`)

  for (const entry of opp.forecast_history ?? []) {
    const closeDate = entry.transition_snapshot.expected_close_date
    if (!closeDate?.to) continue
    const index = amolino.findIndex((change) => change.changed_at === entry.created_at)
    if (index < 0 || amolino[index]!.close_date !== closeDate.to || amolino[index - 1]?.close_date !== closeDate.from)
      fail(
        `forecast_history moves the close date on ${entry.created_at}, but close_date_history has no matching change`,
      )
  }
}

/** Activity timeline entries must be newest first, not after as_of, with unique ids. */
function checkActivity(opp: RawOpportunity, asOf: string, fail: (message: string) => void): void {
  const items = opp.activity ?? []
  const ids = new Set<string>()
  items.forEach((item, index) => {
    if (ids.has(item.id)) fail(`duplicate activity id "${item.id}"`)
    ids.add(item.id)
    if (item.date.slice(0, ISO_DATE_LENGTH) > asOf) fail(`activity "${item.id}" is dated after as_of`)
    if (index > 0 && Date.parse(item.date) > Date.parse(items[index - 1].date)) fail('activity must be newest first')
  })
}

export type SampleCompany = z.infer<typeof sampleCompanySchema>
export type SampleOpportunity = SampleCompany['opportunities'][number]
export type ForecastHistoryEntry = z.infer<typeof forecastHistoryEntrySchema>

/**
 * Loads and validates the sample company. Throws (failing the build) if the file is invalid.
 * Cached per render, so a page with several widgets and <DemoValue> tags reads the file once.
 */
export const getSampleCompany = cache(
  async (): Promise<SampleCompany> => parseSampleCompany(await loadYAML<unknown>(SAMPLE_COMPANY_FILE)),
)

/** Validates raw sample data (the parsed YAML). Throws with every problem found. */
export function parseSampleCompany(raw: unknown): SampleCompany {
  const result = sampleCompanySchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`Invalid sample data in content/${SAMPLE_COMPANY_FILE}: ${result.error.message}`)
  }
  return result.data
}
