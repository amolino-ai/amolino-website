import { Link } from '@/components/Link'
import {
  getIndicatorRowDisplays,
  INDICATOR_ROW_CLASS,
  INDICATOR_ROW_TARGET_CLASS,
} from '@/components/product/opportunity-indicators/indicator-row-display'
import { APP_LABELS, INDICATOR_ORDER } from '@/components/product/opportunity-indicators/labels'
import { formatCurrency, formatDate } from '@/lib/demo-data/format'
import { OpportunityPageSection, type OpportunityPage } from '@/lib/demo-data/opportunity-page'
import type { OpportunityPageCopy, SectionLink } from '@/lib/demo-data/opportunity-page-copy'
import {
  ArrowTopRightOnSquareIcon,
  BoltIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DocumentIcon,
  EnvelopeIcon,
  LightBulbIcon,
  ListBulletIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
} from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { PAGE_LABELS } from './labels'
import {
  Block,
  ColumnCard,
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
 * The three columns of the app's Compass tab (CompassTab/CompassTab.tsx), each drawn as its own card. Sections with
 * a help page of their own are highlighted and link to it (sectionLinks in content/product-widgets/opportunity-page.yaml).
 */

/** The Feed shows this many weekly highlights before "All highlights" (Feed/Highlights/Highlights.tsx). */
const MAX_FEED_HIGHLIGHTS = 3

export interface ColumnProps {
  page: OpportunityPage
  copy: OpportunityPageCopy
  /** Screen-reader text for the Activity row's bars, from the Indicators widget's text. */
  activityBarsLabel: string
}

/** Details: the facts about the deal, in sections the user can collapse and reorder (CompassTab/Details/Details.tsx). */
export function DetailsColumn({ page, copy, activityBarsLabel }: ColumnProps) {
  const links = copy.sectionLinks
  return (
    <ColumnCard title={PAGE_LABELS.columns.details}>
      <IndicatorsSection page={page} link={links[OpportunityPageSection.Indicators]} label={activityBarsLabel} />
      <DetailsSection label={PAGE_LABELS.sections.coreProperties} link={links[OpportunityPageSection.CoreProperties]}>
        <span className="flex justify-center rounded-md py-1 text-xs font-medium text-neutral-700 ring-1 ring-neutral-200">
          {PAGE_LABELS.amolinoSource}
        </span>
        <Properties
          rows={[
            [PAGE_LABELS.value, formatCurrency(page.value)],
            [PAGE_LABELS.estCloseDate, formatDate(page.closeDate, 'mediumDate')],
            [PAGE_LABELS.forecastCategory, copy.forecastCategory],
          ]}
        />
      </DetailsSection>
      <DetailsSection label={PAGE_LABELS.sections.meta} link={links[OpportunityPageSection.Meta]}>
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
      <DetailsSection label={PAGE_LABELS.sections.activityDetails} link={links[OpportunityPageSection.ActivityDetails]}>
        <Properties
          rows={[
            [
              PAGE_LABELS.createdDate,
              page.createdDate ? formatDate(page.createdDate, 'mediumDate') : PAGE_LABELS.empty,
            ],
            [PAGE_LABELS.lastUpdateDate, formatDate(page.lastUpdateDate, 'mediumDate')],
            [PAGE_LABELS.actualCloseDate, PAGE_LABELS.empty],
          ]}
        />
      </DetailsSection>
      <DetailsSection label={PAGE_LABELS.sections.channelPartners} link={links[OpportunityPageSection.ChannelPartners]}>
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
    </ColumnCard>
  )
}

/** Feed: what Amolino has learned about the deal (CompassTab/Feed/Feed.tsx). */
export function FeedColumn({ page, copy }: ColumnProps) {
  const links = copy.sectionLinks
  const statusByField = new Map(page.qualifications.map((q) => [q.field, q.status]))
  return (
    <ColumnCard title={PAGE_LABELS.columns.feed}>
      <FeedItem title={PAGE_LABELS.summaryTitle} link={links[OpportunityPageSection.Summary]}>
        {copy.summary}
      </FeedItem>
      {page.healthSummary && (
        <FeedItem title={PAGE_LABELS.healthTitle} link={links[OpportunityPageSection.Health]}>
          {page.healthSummary}
        </FeedItem>
      )}
      {page.meddpiccNotes.length > 0 && (
        <FeedItem title={PAGE_LABELS.meddpiccTitle} link={links[OpportunityPageSection.Meddpicc]}>
          {page.meddpiccNotes.map((note) => (
            <span key={note.field}>
              <QualificationBadge field={note.field} status={statusByField.get(note.field)} size="inline" />{' '}
              {note.text}{' '}
            </span>
          ))}
        </FeedItem>
      )}
      {page.indicators.highlights.length > 0 && (
        <Block link={links[OpportunityPageSection.WeeklyHighlights]}>
          <SectionTitle title={PAGE_LABELS.weeklyHighlights} action={PAGE_LABELS.allHighlights} />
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
        </Block>
      )}
      <Block link={links[OpportunityPageSection.MutualNextSteps]} className="border-t border-neutral-200 pt-4">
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
      </Block>
    </ColumnCard>
  )
}

/** Playbook: what to do next to win the deal (CompassTab/Playbook/Playbook.tsx). */
export function PlaybookColumn({ page, copy }: ColumnProps) {
  const links = copy.sectionLinks
  return (
    <ColumnCard title={PAGE_LABELS.columns.playbook}>
      <Block link={links[OpportunityPageSection.Qualifications]}>
        <SectionTitle title={PAGE_LABELS.qualifications} action={PAGE_LABELS.view} />
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {page.qualifications.map((q) => (
            <li key={q.field}>
              <QualificationBadge field={q.field} status={q.status} size="tile" />
            </li>
          ))}
        </ul>
      </Block>
      <Block link={links[OpportunityPageSection.ClosingStrategies]}>
        <SectionTitle
          icon={LightBulbIcon}
          title={PAGE_LABELS.closingStrategies}
          count={copy.closingStrategies.length}
          action={PAGE_LABELS.viewAll}
        />
        <ul className="mt-2 flex flex-col gap-1.5">
          {copy.closingStrategies.map((strategy) => (
            <li
              key={strategy}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-neutral-700 ring-1 ring-neutral-200"
            >
              <span className="min-w-0 flex-1 truncate" title={strategy}>
                {strategy}
              </span>
              <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
            </li>
          ))}
        </ul>
      </Block>
      <Block link={links[OpportunityPageSection.ActionPlan]}>
        <SectionTitle icon={BoltIcon} title={PAGE_LABELS.actionPlan} count={1} action={PAGE_LABELS.allActions} />
        <div className="mt-2 rounded-lg p-2.5 text-xs ring-1 ring-neutral-200">
          <p className="flex gap-1 text-sm font-medium">
            <span className="flex-1">{copy.actionPlan.title}</span>
            <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
          </p>
          <p className="mt-2 flex items-center gap-1 text-neutral-600">
            <CalendarDaysIcon aria-hidden="true" className="size-4" />
            {PAGE_LABELS.due}
            <span className="text-neutral-900">{formatDate(copy.actionPlan.due, 'monthDay')}</span>
          </p>
          <p className="mt-1.5 text-neutral-700">{copy.actionPlan.description}</p>
          <p className="mt-2 flex items-center gap-1 text-neutral-600">
            <LightBulbIcon aria-hidden="true" className="size-4" />
            {PAGE_LABELS.relatedStrategies}
          </p>
          <p className="mt-1 flex items-center gap-1 rounded-md px-2 py-1 ring-1 ring-neutral-200">
            <span className="min-w-0 flex-1 truncate" title={copy.actionPlan.relatedStrategy}>
              {copy.actionPlan.relatedStrategy}
            </span>
            <ArrowTopRightOnSquareIcon aria-hidden="true" className="size-3.5 shrink-0 text-neutral-500" />
          </p>
        </div>
      </Block>
      <Block link={links[OpportunityPageSection.Meetings]}>
        <SectionTitle icon={PhoneIcon} title={PAGE_LABELS.meetings} />
        <EmptyState title={PAGE_LABELS.meetingsEmptyTitle} description={PAGE_LABELS.meetingsEmptyDescription} />
      </Block>
    </ColumnCard>
  )
}

/**
 * The Indicators section. Each row links to its part of the section's help page (the page's headings are named
 * after the rows, so "#health" and so on are their anchors).
 */
function IndicatorsSection({ page, link, label }: { page: OpportunityPage; link?: SectionLink; label: string }) {
  const rows = getIndicatorRowDisplays(page.indicators, label)
  return (
    <DetailsSection label={APP_LABELS.sectionTitle} link={link}>
      <ul className="flex flex-col gap-2.5">
        {INDICATOR_ORDER.map((key) => {
          const row = rows[key]
          const content = (
            <>
              <span className="flex-1 text-sm font-medium text-neutral-600">{APP_LABELS.indicators[key]}</span>
              <span className="flex min-w-0 items-center">{row.content}</span>
              <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-600" />
            </>
          )
          return (
            <li key={key} className={clsx(INDICATOR_ROW_CLASS, row.gradient, 'ring-neutral-950/5')}>
              {link ? (
                <Link href={`${link.href}#${key}`} className={clsx(INDICATOR_ROW_TARGET_CLASS, 'hover:bg-white/40')}>
                  {content}
                </Link>
              ) : (
                <div className={INDICATOR_ROW_TARGET_CLASS}>{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </DetailsSection>
  )
}
