import {
  OpportunityPageView,
  type OpportunityPage,
  type OpportunityPageColumnView,
} from '@/lib/demo-data/opportunity-page'
import type { OpportunityPageCopy } from '@/lib/demo-data/opportunity-page-copy'
import { clsx } from 'clsx'
import { DetailsColumn, FeedColumn, PlaybookColumn, type ColumnProps } from './columns'

interface OpportunityPageMapProps {
  view: OpportunityPageView
  page: OpportunityPage
  copy: OpportunityPageCopy
  /** Screen-reader text for the Activity row's bars, from the Indicators widget's text. */
  activityBarsLabel: string
}

/** Each column's component, for the views that show one column on its own. */
const COLUMNS: Record<OpportunityPageColumnView, (props: ColumnProps) => React.JSX.Element> = {
  [OpportunityPageView.Details]: DetailsColumn,
  [OpportunityPageView.Feed]: FeedColumn,
  [OpportunityPageView.Playbook]: PlaybookColumn,
}

/**
 * How wide a column is when shown on its own: about its width in the app, a little wider, so it reads as that
 * column rather than a full page. Feed is the app's wide middle column.
 */
const SINGLE_COLUMN_WIDTH: Record<OpportunityPageColumnView, string> = {
  [OpportunityPageView.Details]: 'max-w-sm',
  [OpportunityPageView.Feed]: 'max-w-xl',
  [OpportunityPageView.Playbook]: 'max-w-sm',
}

/**
 * A labelled wireframe of the app's opportunity page, Compass tab, using one sample opportunity; it shows what's
 * where and is not a working copy of the page. The overview draws the Details, Feed and Playbook columns as three
 * separate cards: side by side on wide cards, as on a desktop screen, and stacked on narrow ones (the app uses tabs
 * on phones, which the article explains). The other views draw one column on its own.
 */
export function OpportunityPageMap({ view, ...columnProps }: OpportunityPageMapProps) {
  const label = columnProps.copy.views[view].label

  if (view === OpportunityPageView.Overview) {
    return (
      <div role="group" aria-label={label} className="@container">
        <div className="grid gap-4 @3xl:grid-cols-[18.5rem_minmax(0,1fr)_13rem]">
          <DetailsColumn {...columnProps} />
          <FeedColumn {...columnProps} />
          <PlaybookColumn {...columnProps} />
        </div>
      </div>
    )
  }

  const Column = COLUMNS[view]
  // A size container, like the overview, so the column's content can't push the article wider than a phone screen.
  return (
    <div role="group" aria-label={label} className="@container">
      <div className={clsx('mx-auto', SINGLE_COLUMN_WIDTH[view])}>
        <Column {...columnProps} />
      </div>
    </div>
  )
}
