import { Link } from '@/components/Link'
import {
  getPiecesInArea,
  OpportunityPageArea,
  OpportunityPagePiece,
  PIECE_AREAS,
} from '@/lib/demo-data/opportunity-page'
import { PIECE_NAME_PLACEHOLDER, type PieceLink } from '@/lib/demo-data/opportunity-page-copy'
import { ArrowRightIcon } from '@heroicons/react/20/solid'
import { clsx } from 'clsx'
import { PAGE_LABELS } from './labels'
import { PIECES, type PieceProps } from './pieces'

/** The Compass tab's three columns, left to right, with their titles (CompassTab/CompassTab.tsx). */
const COLUMNS = [
  { area: OpportunityPageArea.Details, title: PAGE_LABELS.columns.details },
  { area: OpportunityPageArea.Feed, title: PAGE_LABELS.columns.feed },
  { area: OpportunityPageArea.Playbook, title: PAGE_LABELS.columns.playbook },
] as const

/** Space inside a piece's box: the header and tabs are single rows, the columns' sections are blocks. */
const PIECE_PADDING: Record<OpportunityPageArea, string> = {
  [OpportunityPageArea.Header]: 'px-4 py-3',
  [OpportunityPageArea.Tabs]: 'px-3 py-2',
  [OpportunityPageArea.Details]: 'p-4',
  [OpportunityPageArea.Feed]: 'p-4',
  [OpportunityPageArea.Playbook]: 'p-4',
}

/** How wide a piece is when shown on its own: about its width in the app, so it reads as that part of the page. */
const PIECE_ALONE_WIDTH: Record<OpportunityPageArea, string> = {
  [OpportunityPageArea.Header]: 'w-full',
  [OpportunityPageArea.Tabs]: 'w-fit',
  [OpportunityPageArea.Details]: 'max-w-sm',
  [OpportunityPageArea.Feed]: 'max-w-xl',
  [OpportunityPageArea.Playbook]: 'max-w-sm',
}

const BOX_CLASS = 'block min-w-0 rounded-lg bg-white text-neutral-900 ring-1'
const HOVER_CLASS = 'transition-colors hover:bg-primary-50/50 hover:ring-primary-300'

/**
 * A labelled wireframe of an opportunity page, using one sample opportunity, drawn as separate pieces laid out like
 * the app: the header, the tabs, then the Compass tab's Details, Feed and Playbook columns (side by side on wide
 * cards, stacked on narrow ones). Nothing inside a piece is interactive. Every piece highlights on hover, and a piece
 * with a help page (pieceLinks in content/product-widgets/opportunity-page.yaml) is one link to that page.
 */
export function OpportunityPageMap(props: PieceProps) {
  const { copy } = props
  const box = (piece: OpportunityPagePiece) => (
    <PieceBox key={piece} piece={piece} name={copy.pieceNames[piece]} link={copy.pieceLinks[piece]} {...props} />
  )

  return (
    <div role="group" aria-label={copy.label} className="@container">
      <div className="flex flex-col gap-3">
        {getPiecesInArea(OpportunityPageArea.Header).map(box)}
        <div className="flex flex-wrap gap-2">{getPiecesInArea(OpportunityPageArea.Tabs).map(box)}</div>
        <div className="mt-2 grid gap-4 @3xl:grid-cols-[18.5rem_minmax(0,1fr)_13rem]">
          {COLUMNS.map(({ area, title }) => (
            <div key={area} className="flex min-w-0 flex-col gap-3">
              <p className="px-1 text-sm font-semibold text-neutral-600">{title}</p>
              {getPiecesInArea(area).map(box)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** One piece in its box, highlighted on hover. With a help page, the whole box is a link to it. */
function PieceBox({
  piece,
  name,
  link,
  ...pieceProps
}: PieceProps & { piece: OpportunityPagePiece; name: string; link?: PieceLink }) {
  const Piece = PIECES[piece]
  const padding = PIECE_PADDING[PIECE_AREAS[piece]]

  if (!link) {
    return (
      <div
        role="group"
        aria-label={name}
        data-piece={piece}
        className={clsx(BOX_CLASS, HOVER_CLASS, 'ring-neutral-200', padding)}
      >
        <Piece {...pieceProps} />
      </div>
    )
  }
  return (
    <Link
      href={link.href}
      aria-label={link.label}
      data-piece={piece}
      className={clsx(
        BOX_CLASS,
        HOVER_CLASS,
        'group ring-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        padding,
      )}
    >
      <Piece {...pieceProps} />
      {/* Always shown, so readers on touch screens (no hover) can see which pieces open a help page. */}
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-700 group-hover:underline">
        {link.label}
        <ArrowRightIcon aria-hidden="true" className="size-3.5" />
      </span>
    </Link>
  )
}

/**
 * One piece on its own, for a help page about that part of the page. It isn't a link: the reader is already on
 * that piece's page.
 */
export function OpportunityPagePieceMap({ piece, ...pieceProps }: PieceProps & { piece: OpportunityPagePiece }) {
  const { copy } = pieceProps
  const area = PIECE_AREAS[piece]
  const Piece = PIECES[piece]
  // A size container, so the piece's content can't push the article wider than a phone screen.
  return (
    <div
      role="group"
      aria-label={copy.pieceLabel.replace(PIECE_NAME_PLACEHOLDER, copy.pieceNames[piece])}
      className="@container"
    >
      <div className={clsx('mx-auto', BOX_CLASS, 'ring-neutral-200', PIECE_ALONE_WIDTH[area], PIECE_PADDING[area])}>
        <Piece {...pieceProps} />
      </div>
    </div>
  )
}
