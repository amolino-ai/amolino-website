import { OpportunityHealthCategory } from '@/lib/demo-data/app-types.generated'
import { HealthBannerKind, HealthPeriod } from '@/lib/demo-data/opportunity-indicators'
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ExclamationCircleIcon,
  HeartIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/solid'
import type { ComponentType, SVGProps } from 'react'

/** The four indicators, in the app's order (IndicatorsContent.tsx insightItems). */
export enum IndicatorKey {
  Health = 'health',
  Blockers = 'blockers',
  Competitors = 'competitors',
  Activity = 'activity',
}

export const INDICATOR_ORDER = [
  IndicatorKey.Health,
  IndicatorKey.Blockers,
  IndicatorKey.Competitors,
  IndicatorKey.Activity,
] as const

/**
 * Labels copied from the app's UI so the widget reads like the real page. They are hard-coded text in the
 * app's components, so the sync script can't copy them; keep them in step by hand.
 * Paths are under app/web/components/pages/OpportunityDetailsPage/CompassTab/.
 */
export const APP_LABELS = {
  /** Details/Details.tsx: the section label (shown in capitals) */
  sectionTitle: 'Indicators',
  /** Details/IndicatorsContent/IndicatorsContent.tsx: row labels and drawer titles; CompassTab.tsx: "Activity" */
  indicators: {
    [IndicatorKey.Health]: 'Health',
    [IndicatorKey.Blockers]: 'Blockers',
    [IndicatorKey.Competitors]: 'Competitors',
    [IndicatorKey.Activity]: 'Activity',
  },
  /** OpportunityInsightItem.tsx: the row button's aria-label */
  openDetails: (label: string) => `Open ${label} details`,
  /** HealthCloseDate/helpers.tsx */
  banner: {
    [HealthBannerKind.Missed]: 'Missed close date,',
    [HealthBannerKind.LikelyToMiss]: 'Likely to miss',
    [HealthBannerKind.OnTrack]: 'On track for closing on',
  },
  /** HealthHistory/HealthHistory.tsx: period tabs */
  periods: {
    [HealthPeriod.Week]: '1W',
    [HealthPeriod.Month]: '1M',
    [HealthPeriod.SixMonths]: '6M',
    [HealthPeriod.All]: 'All time',
  },
  /** HealthDrawerContent.tsx */
  reasons: 'REASONS',
  noReasons: 'No reasons available',
  /** Reasons/Reasons.tsx */
  showMore: (count: number) => `Show +${count} more`,
  showLess: 'Show less',
  suggestedActions: 'Suggested actions',
  closeSuggestedActions: 'Close suggested actions',
  /** Reasons/ReasonItem/ReasonItem.tsx */
  openSuggestedAction: 'Open suggested action',
  /** CompetitorsDrawerContent.tsx */
  product: 'Product:',
  features: 'Features:',
  emptyValue: '—',
  competitorFallback: 'Competitor',
  /** ActivityDrawerContent.tsx */
  allActivities: 'All activities',
  highlights: 'Highlights',
  /** AllActivitiesContent.tsx and HighlightsContent.tsx */
  noActivity: 'No data available',
  noHighlights: 'No highlights available',
  positiveHighlight: 'Positive highlight',
  negativeHighlight: 'Negative highlight',
  /** TimelineDetailsButton.tsx */
  viewMail: 'View mail',
} as const

/** The health levels left to right, as in Health/Health.tsx and the history chart's axis. */
export const HEALTH_STEPS = [
  OpportunityHealthCategory.critical,
  OpportunityHealthCategory.atRisk,
  OpportunityHealthCategory.progressing,
  OpportunityHealthCategory.healthy,
] as const

type Icon = ComponentType<SVGProps<SVGSVGElement>>

interface HealthStyle {
  /** Text in the level's colour, dark enough to read on white. */
  text: string
  /** Dots, the level bar and icons. */
  fill: string
  /** The level's pale background (the app's LIGHT_COLORS). */
  light: string
  /** Gradient start for the Health row (the app's HEALTH_BG_COLORS). */
  gradientFrom: string
  icon: Icon
}

/**
 * The app's health colours (HealthCategory.enum.ts COLORS and LIGHT_COLORS) mapped to the nearest design tokens.
 * Critical #FA583D -> error, At risk #F69C28 -> secondary (its light colour #FFF1EB is secondary-50),
 * Progressing #0C84BD = primary-600, Healthy #1AA772 -> success. Icons match HEALTH_ICONS.
 */
export const HEALTH_STYLES: Record<OpportunityHealthCategory, HealthStyle> = {
  [OpportunityHealthCategory.critical]: {
    text: 'text-error-600',
    fill: 'bg-error-500',
    light: 'bg-error-50',
    gradientFrom: 'from-error-50',
    icon: ExclamationCircleIcon,
  },
  [OpportunityHealthCategory.atRisk]: {
    text: 'text-secondary-700',
    fill: 'bg-secondary-500',
    light: 'bg-secondary-50',
    gradientFrom: 'from-secondary-50',
    icon: ArrowDownLeftIcon,
  },
  [OpportunityHealthCategory.progressing]: {
    text: 'text-primary-600',
    fill: 'bg-primary-600',
    light: 'bg-primary-50',
    gradientFrom: 'from-primary-50',
    icon: ArrowUpRightIcon,
  },
  [OpportunityHealthCategory.healthy]: {
    text: 'text-success-700',
    fill: 'bg-success-600',
    light: 'bg-success-50',
    gradientFrom: 'from-success-50',
    icon: HeartIcon,
  },
  [OpportunityHealthCategory.unknown]: {
    text: 'text-neutral-600',
    fill: 'bg-neutral-400',
    light: 'bg-neutral-100',
    gradientFrom: 'from-neutral-50',
    icon: QuestionMarkCircleIcon,
  },
}
