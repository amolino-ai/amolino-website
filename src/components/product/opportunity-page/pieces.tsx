import {
  getIndicatorRowDisplays,
  INDICATOR_ROW_CLASS,
  INDICATOR_ROW_TARGET_CLASS,
} from '@/components/product/opportunity-indicators/indicator-row-display'
import { APP_LABELS, INDICATOR_ORDER } from '@/components/product/opportunity-indicators/labels'
import { DataSource, type CorePropertiesOpportunity } from '@/lib/demo-data/core-properties'
import { formatDate } from '@/lib/demo-data/format'
import { OpportunityPagePiece, type OpportunityPage } from '@/lib/demo-data/opportunity-page'
import type { OpportunityPageCopy } from '@/lib/demo-data/opportunity-page-copy'
import type { StrategiesView } from '@/lib/demo-data/strategies'
import {
  ArrowTopRightOnSquareIcon,
  BoltIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentIcon,
  EllipsisVerticalIcon,
  EnvelopeIcon,
  LightBulbIcon,
  ListBulletIcon,
  MapIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
  UsersIcon,
} from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import type { JSX } from 'react'
import { CorePropertiesDisplay } from '../core-properties/CorePropertiesDisplay'
import { PAGE_LABELS } from './labels'
import {
  DetailsSection,
  EmptyState,
  FeedItem,
  Products,
  Properties,
  QualificationBadge,
  SectionTitle,
  SourceCount,
} from './parts'

/**
 * Each piece of the app's opportunity page, drawn without its box: OpportunityPageMap puts it in a box, alone or
 * with the others. Nothing in a piece is interactive. App paths are under app/web/components/pages/OpportunityDetailsPage/.
 */

/** The Feed shows this many weekly highlights, and "All highlights" if there are more (Feed/Highlights/Highlights.tsx). */
const MAX_FEED_HIGHLIGHTS = 4
/** Closing strategies shows this many (Playbook/ClosingStrategies/ClosingStrategies.tsx). */
const MAX_CLOSING_STRATEGIES = 3

export interface PieceProps {
  page: OpportunityPage
  copy: OpportunityPageCopy
  /** Screen-reader text for the Activity row's bars, from the Indicators widget's text. */
  activityBarsLabel: string
  coreProperties: CorePropertiesOpportunity
  /** The opportunity's strategies and action plan, shared with the strategies widgets. */
  strategies: StrategiesView
  /** The CRM tab's label in Core properties. */
  crmLabel: string
}

/** The page title, the previous/next opportunity picker, Mark as and ⋮ (OpportunityDetailsHeader, ManageOpportunity). */
function HeaderPiece({ page }: PieceProps) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="size-7 shrink-0 rounded-md bg-neutral-200" />
      <p className="min-w-0 flex-1 text-base font-semibold">{page.indicators.displayName}</p>
      <span
        aria-hidden="true"
        className="hidden items-center rounded-lg text-sm text-neutral-700 ring-1 ring-neutral-200 @xl:flex"
      >
        <ChevronLeftIcon className="size-8 border-r border-neutral-200 p-2" />
        <span className="flex items-center gap-1 px-3">
          {PAGE_LABELS.opportunities}
          <ChevronDownIcon className="size-4" />
        </span>
        <ChevronRightIcon className="size-8 border-l border-neutral-200 p-2" />
      </span>
      <span className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-neutral-700 ring-1 ring-neutral-200 @md:flex">
        {PAGE_LABELS.markAs}
        <ChevronDownIcon aria-hidden="true" className="size-4" />
      </span>
      <EllipsisVerticalIcon aria-hidden="true" className="size-5 shrink-0 text-neutral-500" />
    </div>
  )
}

/** One of the page's tabs (OpportunityDetails.tsx). The wireframe shows the Compass tab, so that one is selected. */
function Tab({
  icon: Icon,
  label,
  count,
  isSelected,
}: {
  icon: typeof MapIcon
  label: string
  count?: number
  isSelected?: boolean
}) {
  return (
    <span
      className={clsx(
        'flex items-center gap-1.5 text-sm whitespace-nowrap',
        isSelected ? 'font-medium text-neutral-900' : 'text-neutral-600',
      )}
    >
      <Icon aria-hidden="true" className={clsx('size-4', isSelected ? 'text-primary-600' : 'text-neutral-500')} />
      {label}
      {count !== undefined && (
        <span className="rounded-full bg-neutral-100 px-1.5 text-xs text-neutral-700">{count}</span>
      )}
    </span>
  )
}

/**
 * The Indicators section, as in the Health indicators widget but without the details: its rows are not buttons.
 */
function IndicatorsPiece({ page, activityBarsLabel }: PieceProps) {
  const rows = getIndicatorRowDisplays(page.indicators, activityBarsLabel)
  return (
    <DetailsSection label={APP_LABELS.sectionTitle}>
      <ul className="flex flex-col gap-2.5">
        {INDICATOR_ORDER.map((key) => (
          <li key={key} className={clsx(INDICATOR_ROW_CLASS, rows[key].gradient, 'ring-neutral-950/5')}>
            <div className={INDICATOR_ROW_TARGET_CLASS}>
              <span className="flex-1 text-sm font-medium text-neutral-600">{APP_LABELS.indicators[key]}</span>
              <span className="flex min-w-0 items-center">{rows[key].content}</span>
              <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-600" />
            </div>
          </li>
        ))}
      </ul>
    </DetailsSection>
  )
}

/** Details/CorePropertiesContent. */
function CorePropertiesPiece({ coreProperties, crmLabel }: PieceProps) {
  return (
    <CorePropertiesDisplay
      activeSource={DataSource.Amolino}
      properties={coreProperties.sources[DataSource.Amolino]}
      crmLabel={crmLabel}
    />
  )
}

/** Details/MetaContent. */
function MetaPiece({ page }: PieceProps) {
  return (
    <DetailsSection label={PAGE_LABELS.sections.meta}>
      <Properties
        rows={[
          [PAGE_LABELS.owner, page.ownerName],
          [PAGE_LABELS.pipeline, page.pipelineName],
          [PAGE_LABELS.product, <Products key="products" products={page.products} />],
          [
            PAGE_LABELS.source,
            <span key="source" className="flex justify-end gap-2">
              <SourceCount icon={DocumentIcon} count={page.sources.files} />
              <SourceCount icon={EnvelopeIcon} count={page.sources.emails} />
            </span>,
          ],
        ]}
      />
    </DetailsSection>
  )
}

/** Details/ActivityDetailsContent. */
function ActivityDetailsPiece({ page }: PieceProps) {
  return (
    <DetailsSection label={PAGE_LABELS.sections.activityDetails}>
      <Properties
        rows={[
          [PAGE_LABELS.createdDate, page.createdDate ? formatDate(page.createdDate, 'mediumDate') : PAGE_LABELS.empty],
          [PAGE_LABELS.lastUpdateDate, formatDate(page.lastUpdateDate, 'mediumDate')],
          [PAGE_LABELS.actualCloseDate, PAGE_LABELS.empty],
        ]}
      />
    </DetailsSection>
  )
}

/** Details/ChannelPartnersContent. */
function ChannelPartnersPiece() {
  return (
    <DetailsSection label={PAGE_LABELS.sections.channelPartners}>
      <ul className="flex flex-col gap-2">
        {PAGE_LABELS.channelPartners.map((partner) => (
          <li key={partner} className="text-sm">
            <span className="flex justify-between">
              <span className="font-medium text-neutral-700">{partner}</span>
              <span className="text-xs text-neutral-400">{PAGE_LABELS.clear}</span>
            </span>
            <span className="mt-1 flex items-center justify-between rounded-md px-2 py-1 text-neutral-500 ring-1 ring-neutral-200">
              {PAGE_LABELS.empty}
              <ChevronDownIcon aria-hidden="true" className="size-4" />
            </span>
          </li>
        ))}
      </ul>
    </DetailsSection>
  )
}

/** Feed/Qualifications: MEDDPICC notes, each starting with its letter. */
function MeddpiccPiece({ page }: PieceProps) {
  const statusByField = new Map(page.qualifications.map((q) => [q.field, q.status]))
  return (
    <FeedItem title={PAGE_LABELS.meddpiccTitle}>
      {page.meddpiccNotes.map((note) => (
        <span key={note.field}>
          <QualificationBadge field={note.field} status={statusByField.get(note.field)} size="inline" />{' '}
          {note.text}{' '}
        </span>
      ))}
    </FeedItem>
  )
}

/** Feed/Highlights. */
function WeeklyHighlightsPiece({ page }: PieceProps) {
  const hasMore = page.indicators.highlights.length > MAX_FEED_HIGHLIGHTS
  return (
    <>
      <SectionTitle title={PAGE_LABELS.weeklyHighlights} action={hasMore ? PAGE_LABELS.allHighlights : undefined} />
      <ul className="mt-2 flex flex-col gap-2">
        {page.indicators.highlights.slice(0, MAX_FEED_HIGHLIGHTS).map((highlight) => (
          <li key={highlight.title} className="flex gap-2 text-sm">
            {highlight.type === 'positive' ? (
              <PlusIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-600" />
            ) : (
              <MinusIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-error-600" />
            )}
            <span>
              <span className="font-semibold">{highlight.title}:</span> {highlight.detail}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Feed/MutualNextSteps. */
function MutualNextStepsPiece({ page }: PieceProps) {
  return (
    <>
      <SectionTitle
        icon={ListBulletIcon}
        title={PAGE_LABELS.nextStepsTitle}
        count={page.nextSteps.length || undefined}
      />
      <p className="mt-1 text-xs text-neutral-600">{PAGE_LABELS.nextStepsDescription}</p>
      {page.nextSteps.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2">
          {page.nextSteps.map((step) => (
            <li key={step.action} className="flex items-center gap-2 text-sm">
              <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
              <span className="min-w-0 flex-1 truncate">{step.action}</span>
              <span className="text-xs text-neutral-600">{formatDate(step.dueDate, 'shortMonthDay')}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={PAGE_LABELS.nextStepsEmptyTitle} description={PAGE_LABELS.nextStepsEmptyDescription} />
      )}
    </>
  )
}

/** Playbook/Qualifications: one badge per MEDDPICC criterion. */
function QualificationsPiece({ page }: PieceProps) {
  return (
    <>
      <SectionTitle title={PAGE_LABELS.qualifications} action={PAGE_LABELS.view} />
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {page.qualifications.map((q) => (
          <li key={q.field}>
            <QualificationBadge field={q.field} status={q.status} size="tile" />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Playbook/ClosingStrategies. */
function ClosingStrategiesPiece({ strategies: { strategies } }: PieceProps) {
  return (
    <>
      <SectionTitle
        icon={LightBulbIcon}
        title={PAGE_LABELS.closingStrategies}
        count={strategies.length}
        action={PAGE_LABELS.viewAll}
      />
      <ul className="mt-2 flex flex-col gap-1.5">
        {strategies.slice(0, MAX_CLOSING_STRATEGIES).map(({ id, title }) => (
          <li
            key={id}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-neutral-700 ring-1 ring-neutral-200"
          >
            <span className="min-w-0 flex-1 truncate" title={title}>
              {title}
            </span>
            <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Playbook/ActionPlan, with its first action's preview card. */
function ActionPlanPiece({ strategies: { strategies, actions } }: PieceProps) {
  const action = actions[0]!
  const relatedStrategies = strategies.filter(({ id }) => action.strategyIds.includes(id))
  return (
    <>
      <SectionTitle
        icon={BoltIcon}
        title={PAGE_LABELS.actionPlan}
        count={actions.length}
        action={PAGE_LABELS.allActions}
      />
      <div className="mt-2 rounded-lg p-2.5 text-xs ring-1 ring-neutral-200">
        <p className="flex gap-1 text-sm font-medium">
          <span className="flex-1">{action.title}</span>
          <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
        </p>
        <p className="mt-2 flex items-center gap-1 text-neutral-600">
          <CalendarDaysIcon aria-hidden="true" className="size-4" />
          {PAGE_LABELS.due}
          <span className="text-neutral-900">
            {action.due ? formatDate(action.due, 'monthDay') : PAGE_LABELS.empty}
          </span>
        </p>
        <p className="mt-1.5 text-neutral-700">{action.parts[0]!.title}</p>
        <p className="mt-2 flex items-center gap-1 text-neutral-600">
          <LightBulbIcon aria-hidden="true" className="size-4" />
          {PAGE_LABELS.relatedStrategies}
        </p>
        {relatedStrategies.map(({ id, title }) => (
          <p key={id} className="mt-1 flex items-center gap-1 rounded-md px-2 py-1 ring-1 ring-neutral-200">
            <span className="min-w-0 flex-1 truncate" title={title}>
              {title}
            </span>
            <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-3.5 shrink-0 text-neutral-500" />
          </p>
        ))}
      </div>
    </>
  )
}

/** Playbook/Meetings. */
function MeetingsPiece() {
  return (
    <>
      <SectionTitle icon={PhoneIcon} title={PAGE_LABELS.meetings} />
      <EmptyState title={PAGE_LABELS.meetingsEmptyTitle} description={PAGE_LABELS.meetingsEmptyDescription} />
    </>
  )
}

/** Every piece's content, by piece. */
export const PIECES: Record<OpportunityPagePiece, (props: PieceProps) => JSX.Element> = {
  [OpportunityPagePiece.Header]: HeaderPiece,
  [OpportunityPagePiece.CompassTab]: () => <Tab icon={MapIcon} label={PAGE_LABELS.tabs.compass} isSelected />,
  [OpportunityPagePiece.StrategiesTab]: ({ strategies }) => (
    <Tab icon={LightBulbIcon} label={PAGE_LABELS.tabs.strategies} count={strategies.strategies.length} />
  ),
  [OpportunityPagePiece.PeopleTab]: ({ page }) => (
    <Tab icon={UsersIcon} label={PAGE_LABELS.tabs.people} count={page.peopleCount} />
  ),
  [OpportunityPagePiece.Indicators]: IndicatorsPiece,
  [OpportunityPagePiece.CoreProperties]: CorePropertiesPiece,
  [OpportunityPagePiece.Meta]: MetaPiece,
  [OpportunityPagePiece.ActivityDetails]: ActivityDetailsPiece,
  [OpportunityPagePiece.ChannelPartners]: ChannelPartnersPiece,
  [OpportunityPagePiece.Summary]: ({ copy }) => <FeedItem title={PAGE_LABELS.summaryTitle}>{copy.summary}</FeedItem>,
  [OpportunityPagePiece.Health]: ({ page }) => (
    <FeedItem title={PAGE_LABELS.healthTitle}>{page.healthSummary ?? PAGE_LABELS.empty}</FeedItem>
  ),
  [OpportunityPagePiece.Meddpicc]: MeddpiccPiece,
  [OpportunityPagePiece.WeeklyHighlights]: WeeklyHighlightsPiece,
  [OpportunityPagePiece.MutualNextSteps]: MutualNextStepsPiece,
  [OpportunityPagePiece.Qualifications]: QualificationsPiece,
  [OpportunityPagePiece.ClosingStrategies]: ClosingStrategiesPiece,
  [OpportunityPagePiece.ActionPlan]: ActionPlanPiece,
  [OpportunityPagePiece.Meetings]: MeetingsPiece,
}
