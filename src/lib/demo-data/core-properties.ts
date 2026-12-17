/**
 * Data for the Core properties widget: an opportunity's value, close date, stage and forecast category as Amolino
 * and the CRM each have them, and the close date history behind each. Mirrors the app's
 * CompassTab/Details/CorePropertiesContent (CorePropertiesContent.tsx, CloseDatePanel/helpers.ts,
 * CloseDateTrendChart.tsx). Pure and client-safe: it takes the loaded sample company and returns plain data.
 */
import { daysBetween } from './forecast-derive'
import type { CrmProvider, SampleCompany } from './sample-company'

/** Whose values a tab or history shows (the app's OpportunityDataSource). */
export enum DataSource {
  Amolino = 'amolino',
  CRM = 'crm',
}

export const DATA_SOURCES = [DataSource.Amolino, DataSource.CRM] as const

/** One change to a close date: when it changed, the new date and (Amolino only) why. */
export interface CloseDateChange {
  changedAt: string
  closeDate: string
  reason: string | null
}

/** The Core properties one tab shows. */
export interface SourceProperties {
  value: number
  closeDate: string
  stage: string
  forecastCategory: string
  /** Oldest first. */
  closeDateHistory: CloseDateChange[]
}

export interface CorePropertiesOpportunity {
  id: string
  displayName: string
  /** When the opportunity was created: the first change on either history. */
  createdDate: string
  sources: Record<DataSource, SourceProperties>
}

/** Builds the widget's data for the given sample opportunities. Throws if one lacks CRM values or a history. */
export function getCorePropertiesOpportunities(
  company: SampleCompany,
  ids: readonly string[],
): CorePropertiesOpportunity[] {
  return ids.map((id) => {
    const opp = company.opportunities.find((o) => o.id === id)
    if (!opp) throw new Error(`Unknown sample opportunity "${id}" in the Core properties widget`)
    const { crm_fields: crm, close_date_history: history } = opp
    if (!crm || !history || !opp.forecast_category) {
      throw new Error(
        `Sample opportunity "${id}" needs crm_fields, close_date_history and forecast_category for Core properties`,
      )
    }
    const amolinoHistory = history.amolino.map((c) => ({
      changedAt: c.changed_at,
      closeDate: c.close_date,
      reason: c.reason,
    }))
    const crmHistory = history.crm.map((c) => ({ changedAt: c.changed_at, closeDate: c.close_date, reason: null }))
    const firstChanges = [amolinoHistory[0]!.changedAt, crmHistory[0]!.changedAt].sort()

    return {
      id: opp.id,
      displayName: opp.display_name,
      createdDate: firstChanges[0]!,
      sources: {
        [DataSource.Amolino]: {
          value: opp.value,
          closeDate: opp.expected_close_date,
          stage: opp.pipeline_stage,
          forecastCategory: opp.forecast_category,
          closeDateHistory: amolinoHistory,
        },
        [DataSource.CRM]: {
          value: crm.value,
          closeDate: crm.expected_close_date,
          stage: crm.pipeline_stage,
          forecastCategory: opp.crm_forecast_category,
          closeDateHistory: crmHistory,
        },
      },
    }
  })
}

/** Which way a change moved the close date (CloseDateTrendChart.tsx status). */
export enum CloseDateDirection {
  Initial = 'initial',
  PushedOut = 'pushed-out',
  PulledIn = 'pulled-in',
}

/** One entry in the revision log (CloseDatePanel/helpers.ts getCloseDateRevisions). */
export interface CloseDateRevision extends CloseDateChange {
  previousCloseDate: string | null
  /** Days the close date moved: positive when it moved later. Null for the first date. */
  daysDifference: number | null
  direction: CloseDateDirection
}

/** The history as revisions, oldest first. The app lists them newest first. */
export function getCloseDateRevisions(history: readonly CloseDateChange[]): CloseDateRevision[] {
  return history.map((change, index) => {
    const previous = history[index - 1]
    if (!previous) {
      return { ...change, previousCloseDate: null, daysDifference: null, direction: CloseDateDirection.Initial }
    }
    const daysDifference = daysBetween(previous.closeDate, change.closeDate)
    return {
      ...change,
      previousCloseDate: previous.closeDate,
      daysDifference,
      // CloseDateTrendChart.tsx: anything not later counts as pulled in.
      direction: daysDifference > 0 ? CloseDateDirection.PushedOut : CloseDateDirection.PulledIn,
    }
  })
}

/** The figures at the top of Close date history (getCloseDateStats). */
export interface CloseDateStats {
  originalClose: string
  currentClose: string
  /** Days from the original close date to the current one: positive when it slipped later. */
  netSlipDays: number
  revisions: number
}

export function getCloseDateStats(history: readonly CloseDateChange[]): CloseDateStats {
  const originalClose = history[0]!.closeDate
  const currentClose = history[history.length - 1]!.closeDate
  return {
    originalClose,
    currentClose,
    netSlipDays: daysBetween(originalClose, currentClose),
    revisions: Math.max(history.length - 1, 0),
  }
}

/** formatNetSlip: under this many days, the slip is shown in days; from it, in months. */
const DAYS_SHOWN_AS_DAYS = 30
const DAYS_PER_MONTH = 30
/** Months are rounded to the nearest half. */
const MONTH_STEPS = 2

/** How the net slip is shown: in days, or (from a month) in months rounded to the nearest half. Signed. */
export type NetSlip = { unit: 'days'; amount: number } | { unit: 'months'; amount: number }

export function getNetSlip(days: number): NetSlip {
  if (Math.abs(days) < DAYS_SHOWN_AS_DAYS) return { unit: 'days', amount: days }
  const months = Math.round((Math.abs(days) / DAYS_PER_MONTH) * MONTH_STEPS) / MONTH_STEPS
  return { unit: 'months', amount: Math.sign(days) * months }
}

/** The chart's ranges (CloseDateTrendChart.tsx): across, when changes were made; up, the close dates. */
export interface CloseDateChartDomain {
  /** Earliest and latest change, stretched to the opportunity's creation and today. */
  updated: [string, string]
  /** Earliest and latest close date, stretched to the creation date and today, so the Timeline line fits. */
  closeDate: [string, string]
}

export function getCloseDateChartDomain(
  history: readonly CloseDateChange[],
  createdDate: string,
  asOf: string,
): CloseDateChartDomain {
  const changed = history.map((c) => c.changedAt)
  const closeDates = history.map((c) => c.closeDate)
  const earliest = (dates: string[]) => [...dates].sort()[0]!
  const latest = (dates: string[]) => [...dates].sort().at(-1)!
  return {
    updated: [earliest([...changed, createdDate, asOf]), latest([...changed, asOf])],
    closeDate: [earliest([...closeDates, createdDate]), latest([...closeDates, asOf])],
  }
}

/** The CRM names the app shows (getCRMProviderLabel). */
export const CRM_LABELS: Record<CrmProvider, string> = {
  hubspot: 'HubSpot',
  salesforce: 'Salesforce',
}
