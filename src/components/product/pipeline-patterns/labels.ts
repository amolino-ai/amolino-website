import {
  PipelinePatternCardKey,
  PipelinePriorityGroupKey,
  type MEDDPICCFieldKey,
} from '@/lib/demo-data/app-types.generated'
import {
  ArrowRightEndOnRectangleIcon,
  ArrowRightStartOnRectangleIcon,
  CalendarDaysIcon,
  ChatBubbleLeftEllipsisIcon,
  CurrencyDollarIcon,
  ExclamationCircleIcon,
  FaceFrownIcon,
  FlagIcon,
  PauseCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import type { ComponentType, SVGProps } from 'react'

/**
 * Text copied from the app's Pipeline page so the widgets read like the real one. It is hard-coded in the app's
 * components, so the sync script can't copy it; keep it in step by hand.
 * Paths are under app/web/components/pages/Pipeline/PipelinePageContent/PipelinePatternsAccordion/.
 */
export const APP_LABELS = {
  /** config/appRoutes.ts: the tab, and the first part of a pattern list's breadcrumb */
  pipeline: 'Pipeline',
  /** PipelinePatternsAccordion.tsx: priorityGroupConfigs */
  groups: {
    [PipelinePriorityGroupKey.Decaying]: 'Decaying',
    [PipelinePriorityGroupKey.BadCrmHygiene]: 'Bad CRM Hygiene',
    [PipelinePriorityGroupKey.ExecutionRisk]: 'Execution risk',
  },
  groupTitle: (label: string, patterns: number) => `${label} (${patterns} patterns)`,
  /** AccordionMetrics.tsx */
  addMetric: 'Add metric',
  totalValue: 'Total value',
  opportunities: 'Opportunities',
  averageValue: 'Avg. value',
  /** CardHeader.tsx */
  openPattern: (title: string) => `Open ${title} opportunities`,
  /** CardFooter.tsx */
  footer: 'Opportunities ($/count)',
  /** MetricBadge period, in every card */
  lastWeek: 'last week',
} as const

/** Each card's text: the info tooltip, its two numbers and its chart (PipelineCards/<Pattern>Card.tsx). */
export const CARD_TEXT: Record<
  PipelinePatternCardKey,
  { info: string; metrics: readonly [string] | readonly [string, string]; chart: string }
> = {
  [PipelinePatternCardKey.Stalled]: {
    info: 'Opportunities that have activity but are not progressing towards closing.',
    metrics: ['Friction index', 'Median amount'],
    chart: 'Value by opportunity difficulty',
  },
  [PipelinePatternCardKey.Slipping]: {
    info: 'Opportunities that keep getting pushed out.',
    metrics: ['Median deal value'],
    chart: 'Health distribution of slipping opportunities',
  },
  [PipelinePatternCardKey.Zombie]: {
    info: 'Opportunities that are alive but have had no activity and are likely dead.',
    metrics: ['Median days since last activity', 'Median amount'],
    chart: 'Total value by inactivity periods',
  },
  [PipelinePatternCardKey.GoneSilent]: {
    info: 'Opportunities where the buying committee has stopped responding despite continued outreach from the team.',
    metrics: ['Avg. days since last response', 'Median amount'],
    chart: 'Value by days since last response',
  },
  [PipelinePatternCardKey.PushedIn]: {
    info: 'Opportunities that were expected to close last quarter but have been pushed into this quarter.',
    metrics: ['Times previous pushed (median)', 'Median amount'],
    chart: 'Number of pushes by opportunity size',
  },
  [PipelinePatternCardKey.PastCloseDate]: {
    info: 'Opportunities whose close date in the CRM is in the past.',
    metrics: ['Number of opportunities', 'Median opportunity value'],
    chart: 'Opportunity count by weeks past',
  },
  [PipelinePatternCardKey.MissingCloseAmount]: {
    info: "Opportunities with an upcoming close date that don't have a deal amount in the CRM.",
    metrics: ['Avg. days in pipeline', 'Days to close (median)'],
    chart: 'Opportunity count by weeks remaining to close',
  },
  [PipelinePatternCardKey.HollowQualification]: {
    info: 'Opportunities with major gaps in MEDDPICC qualification.',
    metrics: ['Avg. qualification completion', 'Median amount'],
    chart: 'MEDDPICC completion radar',
  },
  [PipelinePatternCardKey.NextStepMissing]: {
    info: "Opportunities that don't have a mutual next step with the customer.",
    metrics: ['Max days since last next step', 'Median age of opps'],
    chart: 'Value by days since last next step',
  },
  [PipelinePatternCardKey.StakeholderEngagement]: {
    info: 'Opportunities where the buying committee is smaller than the average buying committee for similar deals.',
    metrics: ['Stakeholder gap', 'Median stakeholders'],
    chart: 'Opportunities by stakeholder gap',
  },
}

/** What a card says when no deal is in its pattern (EmptyCardBody/helpers.tsx). */
export const EMPTY_CARD_TEXT: Record<PipelinePatternCardKey, { title: string; description: string }> = {
  [PipelinePatternCardKey.Stalled]: {
    title: 'Smooth sailing!',
    description: 'None of your opportunities are currently stalled.',
  },
  [PipelinePatternCardKey.Slipping]: {
    title: 'Holding steady.',
    description: 'No slipping opportunities right now.',
  },
  [PipelinePatternCardKey.Zombie]: {
    title: 'No zombies here!',
    description: 'Your pipeline is fully alive and active.',
  },
  [PipelinePatternCardKey.GoneSilent]: {
    title: 'Consistent communication.',
    description: 'Prospects are actively engaging with you.',
  },
  [PipelinePatternCardKey.PushedIn]: {
    title: 'Right on schedule.',
    description: 'No close dates are repeatedly being pushed.',
  },
  [PipelinePatternCardKey.PastCloseDate]: {
    title: 'All caught up!',
    description: 'No opportunities have missed their target close dates.',
  },
  [PipelinePatternCardKey.MissingCloseAmount]: {
    title: 'Data looks complete.',
    description: 'All active opportunities have a close amount.',
  },
  [PipelinePatternCardKey.HollowQualification]: {
    title: 'Solid foundation.',
    description: 'Your active opportunities have proper sales qualifications.',
  },
  [PipelinePatternCardKey.NextStepMissing]: {
    title: 'Great pipeline hygiene!',
    description: 'Every opportunity has a clear next step.',
  },
  [PipelinePatternCardKey.StakeholderEngagement]: {
    title: 'Well connected!',
    description: 'Your opportunities have healthy stakeholder engagement.',
  },
}

/** StalledChart.tsx, from least to most friction. */
export const FRICTION_LABELS = ['Low friction', 'Moderate', 'High friction'] as const
/** PushedInChart.tsx, from fewest to most pushes. */
export const PUSH_LABELS = ['1X', '2X', '3X+'] as const
/** GoneSilentChart.tsx: the days labelled along the bottom. */
export const SILENT_DAY_LABELS: Readonly<Record<number, string>> = {
  7: '7 days',
  14: '14 days',
  21: '21 days',
  30: '30+',
}

/** HollowQualificationChart.tsx: RADAR_FIELDS */
export const MEDDPICC_LABELS: Record<MEDDPICCFieldKey, string> = {
  metrics: 'Metrics',
  economic_buyer: 'Economic buyer',
  decision_criteria: 'Decision criteria',
  decision_process: 'Decision process',
  paper_process: 'Paper process',
  identify_pain: 'Identify pain',
  champion: 'Champion',
  competition: 'Competition',
}

/** The Heroicons nearest to the app's Remix icons (PipelinePatternCardIcon in types.ts). */
export const PATTERN_ICONS: Record<PipelinePatternCardKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  [PipelinePatternCardKey.Stalled]: PauseCircleIcon,
  [PipelinePatternCardKey.Slipping]: ArrowRightEndOnRectangleIcon,
  [PipelinePatternCardKey.Zombie]: FaceFrownIcon,
  [PipelinePatternCardKey.GoneSilent]: ChatBubbleLeftEllipsisIcon,
  [PipelinePatternCardKey.PushedIn]: ArrowRightStartOnRectangleIcon,
  [PipelinePatternCardKey.PastCloseDate]: CalendarDaysIcon,
  [PipelinePatternCardKey.MissingCloseAmount]: CurrencyDollarIcon,
  [PipelinePatternCardKey.HollowQualification]: ExclamationCircleIcon,
  [PipelinePatternCardKey.NextStepMissing]: FlagIcon,
  [PipelinePatternCardKey.StakeholderEngagement]: UserGroupIcon,
}
